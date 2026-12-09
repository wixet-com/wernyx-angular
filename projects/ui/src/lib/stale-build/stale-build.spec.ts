import { NavigationError } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { isStaleBuildError, reloadOnStaleBuild } from './stale-build';

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => void values.delete(key),
    setItem: (key, value) => void values.set(key, value),
  };
}

const missingChunk = new TypeError(
  'Failed to fetch dynamically imported module: https://app.test/products-page-AB12.js',
);
const navigation = (error: unknown) => new NavigationError(1, '/products?sort=name', error);

describe('reload on a stale build', () => {
  it('recognizes a missing chunk in every browser, and nothing else', () => {
    expect(isStaleBuildError(missingChunk)).toBe(true);
    expect(
      isStaleBuildError(new TypeError('error loading dynamically imported module: x.js')),
    ).toBe(true);
    expect(isStaleBuildError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isStaleBuildError(new Error('Cannot read properties of undefined'))).toBe(false);
  });

  it('loads the page again once, and not in a loop', () => {
    let now = 100_000;
    const reload = vi.fn();
    const storage = memoryStorage();
    const handler = reloadOnStaleBuild({ reload, storage: () => storage, now: () => now });

    handler(navigation(missingChunk));
    expect(reload).toHaveBeenCalledWith('/products?sort=name');

    now += 5_000;
    handler(navigation(missingChunk));
    expect(reload).toHaveBeenCalledTimes(1);

    now += 10_000;
    handler(navigation(missingChunk));
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('leaves other errors alone, and does not reload without storage', () => {
    const reload = vi.fn();
    reloadOnStaleBuild({ reload, storage: memoryStorage })(navigation(new Error('bug')));
    reloadOnStaleBuild({
      reload,
      storage: () => {
        throw new DOMException('blocked', 'SecurityError');
      },
    })(navigation(missingChunk));
    expect(reload).not.toHaveBeenCalled();
  });
});

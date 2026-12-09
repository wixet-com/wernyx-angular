/// <reference types="node" />
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STORY_ICONS } from '../../../.storybook/icons';
import { WX_LIBRARY_ICONS } from './icon';

/** The library's .ts/.html files (without tests). */
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.(ts|html)$/.test(name) && !name.endsWith('.spec.ts') ? [path] : [];
  });
}

/** Icon names used in the code (not in documentation comments). */
function iconNames(files: string[]): Set<string> {
  const used = new Set<string>();
  for (const file of files) {
    const code = readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/<!--[\s\S]*?-->/g, '');
    for (const match of code.matchAll(
      /(?:\bwxIcon|iconStart|iconEnd)\s*[=:]\s*["']([a-z0-9-]+)["']/g,
    )) {
      used.add(match[1]);
    }
  }
  return used;
}

// Paths from the repository root, where `ng test ui` runs.
const all = ['src', 'chart', 'data-table'].flatMap((dir) =>
  sources(join(process.cwd(), 'projects/ui', dir)),
);
const isStory = (file: string) => file.endsWith('.stories.ts') || file.includes('/playground/');

describe('icons by name', () => {
  it('those used by the components are registered in the library', () => {
    const used = iconNames(all.filter((file) => !isStory(file)));
    expect(used.size).toBeGreaterThan(5);
    expect([...used].filter((name) => !(name in WX_LIBRARY_ICONS))).toEqual([]);
  });

  it('those used by the stories are registered in .storybook/icons.ts', () => {
    const used = iconNames(all.filter(isStory));
    const registered = { ...WX_LIBRARY_ICONS, ...STORY_ICONS };
    expect([...used].filter((name) => !(name in registered))).toEqual([]);
  });
});

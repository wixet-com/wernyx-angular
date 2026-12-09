// Each library ships its own LICENSE (ng-packagr only copies assets from inside the library), so the
// copies must stay identical to the repository's, and every package.json must say MIT.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const license = read('LICENSE');

for (const library of ['ui', 'api', 'auth', 'monitoring']) {
  test(`projects/${library} ships the repository's MIT license`, () => {
    assert.equal(read(`projects/${library}/LICENSE`), license);
    assert.equal(JSON.parse(read(`projects/${library}/package.json`)).license, 'MIT');
  });
}

test('the repository is MIT', () => {
  assert.match(license, /^MIT License\n/);
  assert.equal(JSON.parse(read('package.json')).license, 'MIT');
});

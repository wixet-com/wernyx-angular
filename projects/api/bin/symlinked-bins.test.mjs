import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

// pnpm installs @wixet/api as a symlink, so `node_modules/.bin` starts each bin through it.
describe('the bins started through a symlink', () => {
  const directory = mkdtempSync(join(tmpdir(), 'wixet-api-bins-'));
  after(() => rmSync(directory, { recursive: true, force: true }));
  const contract = join(directory, 'openapi.json');
  writeFileSync(contract, JSON.stringify({ openapi: '3.1.0', paths: {} }));
  const linked = join(directory, 'bin');
  symlinkSync(dirname(fileURLToPath(import.meta.url)), linked, 'dir');

  for (const bin of ['wixet-api-lists', 'wixet-api-forms']) {
    it(`${bin} writes its output`, () => {
      const output = join(directory, `${bin}.ts`);
      execFileSync(process.execPath, [join(linked, `${bin}.mjs`), contract, output]);
      assert.ok(readFileSync(output, 'utf8').length > 0);
    });
  }
});

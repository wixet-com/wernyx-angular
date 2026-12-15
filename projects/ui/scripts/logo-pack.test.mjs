import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('the packaged theme points to the original light and dark symbols', async () => {
  const theme = await readFile('dist/ui/styles/themes.css', 'utf8');

  for (const scheme of ['light', 'dark']) {
    const asset = `assets/icon-${scheme}.svg`;
    assert.ok(theme.includes(`url('../${asset}')`));
    assert.deepEqual(await readFile(`dist/ui/${asset}`), await readFile(`projects/ui/${asset}`));
  }
});

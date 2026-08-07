import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';

const files = ['api.js', 'render.js', 'styles.css'];

test('web public presentation modules are present', async () => {
  for (const file of files) await access(new URL(`../public/${file}`, import.meta.url));
  assert.equal(files.length, 3);
});

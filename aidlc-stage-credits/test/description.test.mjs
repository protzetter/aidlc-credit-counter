import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readProjectDescription } from '../src/project.mjs';
import { PAGE_TITLE } from '../src/dashboard.mjs';
const dir = (text) => {
  const d = mkdtempSync(join(tmpdir(), 'desc-'));
  if (text !== null) writeFileSync(join(d, 'PRODUCT.md'), text);
  return d;
};
test('description: the first paragraph of Product Purpose as plain text, without the Success sentence', () => {
  const d = dir('# Product\n## Users\nx\n## Product Purpose\n`tool` reports **credits**. See [docs](http://x).\nSuccess: a reader sees it.\n\nSecond paragraph.\n## Positioning\ny\n');
  assert.equal(readProjectDescription(d), 'tool reports credits. See docs.');
});
test('description: empty when PRODUCT.md or the section is missing', () => {
  assert.equal(readProjectDescription(dir(null)), '');
  assert.equal(readProjectDescription(dir('# Product\n## Users\nx\n')), '');
});
test('the page title is AI-DLC Project Dashboard', () => {
  assert.equal(PAGE_TITLE, 'AI-DLC Project Dashboard');
});

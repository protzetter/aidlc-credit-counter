import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

// All declarations of every rule whose selector list names `.explain__body table`.
function declarationsFor(selector) {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css)) !== null) {
    const selectors = m[1].split(',').map((s) => s.trim());
    if (selectors.includes(selector)) out.push(m[2]);
  }
  return out.join(';');
}

test('FR8.1/D8: the hours table of the explanation sits in a frame that scrolls sideways, so the page does not', () => {
  const rules = declarationsFor('.explain__body table');
  assert.match(rules, /overflow-x:\s*auto/, 'the table frame scrolls sideways');
  assert.match(rules, /display:\s*block/, 'the table is a block so the frame can scroll');
  assert.match(rules, /max-width:\s*100%/, 'the frame never grows wider than the page');
});

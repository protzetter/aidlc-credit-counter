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

test('BR5.1/FR5.4: the models control is a real button with its state and target named, so the keyboard reaches it', () => {
  const src = readFileSync(new URL('../src/IntentDetail.jsx', import.meta.url), 'utf8');
  const at = src.indexOf('data-testid={`models-toggle-${s.stage}`}');
  assert.ok(at > 0, 'the models control carries a test id');
  const open = src.lastIndexOf('<button', at);
  const control = src.slice(open, at);
  assert.match(control, /type="button"/);
  assert.match(control, /aria-expanded=\{shown\}/);
  assert.match(control, /aria-controls=\{rowId\}/);
  assert.match(control, /onClick=\{\(\) => toggleModels\(s\.stage\)\}/);
  // the row it opens has the id the button names, and no click handler sits on a non-interactive element
  assert.match(src, /<tr key=\{`\$\{s\.stage\}-models`\} id=\{rowId\}/);
  assert.doesNotMatch(src, /<(div|span|td|tr)[^>]*onClick/);
});

test('BR5.1: the models row and its table are styled, and a model table has a caption', () => {
  assert.match(declarationsFor('.models-row > td'), /padding:/);
  assert.match(declarationsFor('table.models'), /font-size:/);
  const src = readFileSync(new URL('../src/IntentDetail.jsx', import.meta.url), 'utf8');
  assert.match(src, /<caption>Claude Code models in \{s\.stage\}<\/caption>/);
  assert.match(src, /Claude Code dollars \(est\.\)/);
});

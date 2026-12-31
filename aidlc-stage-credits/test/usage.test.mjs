import test from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { claudeFolderName, findClaudeSessions, readClaudeUsage } from '../src/project.mjs';
import { collectUsage, skippedWarning } from '../src/usage.mjs';
import { addRecord, newFigures } from '../src/claude.mjs';
import { BUILT_IN_PRICES } from '../src/prices.mjs';

const sample = new URL('./fixtures/claude-sample/', import.meta.url);
const expected = JSON.parse(readFileSync(new URL('expected.json', sample), 'utf8'));
const sampleRoot = new URL('claude-root/', sample).pathname;

const tmp = () => realpathSync(mkdtempSync(join(tmpdir(), 'usage-')));
const rec = (cwd, id, ts = '2026-01-01T10:00:00Z', session = 's1') =>
  JSON.stringify({
    type: 'assistant',
    sessionId: session,
    cwd,
    timestamp: ts,
    message: { id, model: 'claude-sonnet-4-5-x', usage: { input_tokens: 1, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } },
  });
const put = (file, text) => {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
};

test('FR1.1/NFR1: the sample sessions give exactly the hand-worked figures', () => {
  const files = findClaudeSessions(sampleRoot, expected.project_root);
  assert.equal(files.length, 4);
  const r = readClaudeUsage(files, expected.project_root);
  assert.equal(r.records.length, expected.records_counted);
  assert.equal(r.skippedLines, expected.skipped_lines);
  assert.equal(r.skippedFiles, 0);
  const stage = (lo, hi) => {
    const fig = newFigures();
    const from = Date.parse(lo);
    const to = Date.parse(hi);
    for (const x of r.records) if (x.time >= from && x.time < to) addRecord(fig, x, BUILT_IN_PRICES);
    return fig;
  };
  const check = (fig, e) => {
    assert.equal(fig.records, e.records);
    assert.deepEqual(fig.tokens, e.tokens);
    assert.equal(fig.totalTokens, e.totalTokens);
    assert.equal(String(fig.pico), e.pico);
    assert.equal(fig.unpriced, e.unpriced);
    assert.equal(fig.incomplete, e.incomplete);
  };
  check(stage(...expected.windows.alpha), expected.alpha);
  check(stage(...expected.windows.beta), expected.beta);
  const all = newFigures();
  for (const x of r.records) addRecord(all, x, BUILT_IN_PRICES);
  assert.deepEqual(all.tokens, expected.total.tokens);
  assert.equal(all.totalTokens, expected.total.totalTokens);
  assert.equal(String(all.pico), expected.total.pico);
  assert.equal(all.unpriced, expected.total.unpriced);
  assert.equal(all.incomplete, expected.total.incomplete);
  const outside = newFigures();
  for (const x of r.records) {
    if (!(x.time >= Date.parse(expected.windows.alpha[0]) && x.time < Date.parse(expected.windows.alpha[1])) && !(x.time >= Date.parse(expected.windows.beta[0]) && x.time < Date.parse(expected.windows.beta[1]))) {
      addRecord(outside, x, BUILT_IN_PRICES);
    }
  }
  check(outside, expected.outside);
});

test('FR1.2: the folder name Claude Code uses replaces every non-alphanumeric character with a dash', () => {
  assert.equal(claudeFolderName('/Users/a.b/dev/my_project'), '-Users-a-b-dev-my-project');
});

test('FR1.2: the project folder and a subfolder match; another project is left out', () => {
  const claude = tmp();
  const root = '/work/proj';
  put(join(claude, claudeFolderName(root), 'a.jsonl'), `${rec(root, 'm1')}\n`);
  put(join(claude, claudeFolderName(`${root}/sub`), 'b.jsonl'), `${rec(`${root}/sub`, 'm2')}\n`);
  put(join(claude, claudeFolderName('/work/proj2'), 'c.jsonl'), `${rec('/work/proj2', 'm3')}\n`);
  put(join(claude, claudeFolderName('/work/other'), 'd.jsonl'), `${rec('/work/other', 'm4')}\n`);
  const files = findClaudeSessions(claude, root);
  // The folder of proj2 starts with the name of proj, so it is a candidate; its records fail the folder check.
  assert.equal(files.length, 3);
  const r = readClaudeUsage(files, root);
  assert.deepEqual(r.records.map((x) => x.recordId).sort(), ['m1', 'm2']);
  rmSync(claude, { recursive: true, force: true });
});

test('R-05: a session that changes folder counts only the records inside the project', () => {
  const claude = tmp();
  const root = '/work/proj';
  put(join(claude, claudeFolderName(root), 'a.jsonl'), [rec(root, 'm1'), rec('/elsewhere', 'm2'), rec(`${root}/`, 'm3'), '{"type":"assistant","sessionId":"s1","timestamp":"2026-01-01T10:00:00Z","message":{"id":"m4","usage":{"input_tokens":1}}}'].join('\n') + '\n');
  const r = readClaudeUsage(findClaudeSessions(claude, root), root);
  assert.deepEqual(r.records.map((x) => x.recordId), ['m1', 'm3']); // m4 has no working folder: skipped
  rmSync(claude, { recursive: true, force: true });
});

test('R-01: a resumed session copied into a second file counts once', () => {
  const claude = tmp();
  const root = '/work/proj';
  const text = `${rec(root, 'm1')}\n`;
  put(join(claude, claudeFolderName(root), 'a.jsonl'), text);
  put(join(claude, claudeFolderName(root), 'b.jsonl'), text);
  assert.equal(readClaudeUsage(findClaudeSessions(claude, root), root).records.length, 1);
  rmSync(claude, { recursive: true, force: true });
});

test('FR1.5: an unreadable file is skipped and named once; a bad line is counted; the run goes on', () => {
  const claude = tmp();
  const root = '/work/proj';
  const dir = join(claude, claudeFolderName(root));
  put(join(dir, 'good.jsonl'), `${rec(root, 'm1')}\nbroken\n`);
  const bad = join(dir, 'locked.jsonl');
  put(bad, `${rec(root, 'm2')}\n`);
  chmodSync(bad, 0o000);
  const r = readClaudeUsage(findClaudeSessions(claude, root), root);
  chmodSync(bad, 0o600);
  if (process.getuid && process.getuid() === 0) {
    // A superuser can read any file: nothing is unreadable here.
    assert.equal(r.skippedFiles, 0);
  } else {
    assert.equal(r.skippedFiles, 1);
    assert.equal(r.firstUnreadable, bad);
    assert.equal(r.records.length, 1);
  }
  assert.equal(r.skippedLines, 1);
  const warning = skippedWarning(r);
  assert.match(warning, /^Warning: skipped /);
  assert.doesNotMatch(warning, /broken/);
  assert.equal(skippedWarning({ skippedFiles: 0, skippedLines: 0, firstUnreadable: null }), '');
  rmSync(claude, { recursive: true, force: true });
});

test('FR3.8: neither tool present gives one error naming both folders', () => {
  const root = tmp();
  const r = collectUsage({ sessionsRoot: join(root, 'kiro'), claudeRoot: join(root, 'claude'), projectRoot: root });
  assert.match(r.error, /No usage found for /);
  assert.ok(r.error.includes(join(root, 'kiro')));
  assert.ok(r.error.includes(join(root, 'claude')));
  rmSync(root, { recursive: true, force: true });
});

test('FR3.4: one tool present gives its data and no mention of the other', () => {
  const root = tmp();
  const claude = join(root, 'claude');
  put(join(claude, claudeFolderName(root), 'a.jsonl'), `${rec(root, 'm1')}\n`);
  const r = collectUsage({ sessionsRoot: join(root, 'kiro'), claudeRoot: claude, projectRoot: root });
  assert.equal(r.error, undefined);
  assert.equal(r.claude.present, true);
  assert.equal(r.kiro.present, false);
  assert.equal(r.warning, '');
  rmSync(root, { recursive: true, force: true });
});

test('FR3.7: Kiro sessions alone are enough, as before', () => {
  const root = tmp();
  const kiro = join(root, 'kiro');
  put(join(kiro, 'ws', 's1', 'session.json'), JSON.stringify({ workspacePaths: [root] }));
  put(join(kiro, 'ws', 's1', 'messages.jsonl'), '');
  const r = collectUsage({ sessionsRoot: kiro, projectRoot: root });
  assert.equal(r.kiro.present, true);
  assert.equal(r.claude.present, false);
  rmSync(root, { recursive: true, force: true });
});

test('NFR6/BR7.1: a generated 100 MB folder is read in 10 seconds or less', () => {
  const claude = tmp();
  const root = '/work/big';
  const dir = join(claude, claudeFolderName(root));
  mkdirSync(dir, { recursive: true });
  const filler = 'x'.repeat(2000);
  const line = (i) =>
    JSON.stringify({
      type: 'assistant',
      sessionId: 's',
      cwd: root,
      timestamp: '2026-01-01T10:00:00Z',
      message: { id: `m${i}`, model: 'claude-sonnet-4-5-x', content: [{ type: 'text', text: filler }], usage: { input_tokens: 1, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } },
    });
  const per = 5000;
  const files = 10;
  let n = 0;
  for (let f = 0; f < files; f++) {
    const lines = [];
    for (let i = 0; i < per; i++) lines.push(line(n++));
    writeFileSync(join(dir, `f${f}.jsonl`), `${lines.join('\n')}\n`);
  }
  const started = Date.now();
  const r = readClaudeUsage(findClaudeSessions(claude, root), root);
  const seconds = (Date.now() - started) / 1000;
  rmSync(claude, { recursive: true, force: true });
  assert.equal(r.records.length, per * files);
  assert.ok(seconds <= 10, `read took ${seconds} seconds; the target is 10 seconds or less`);
});

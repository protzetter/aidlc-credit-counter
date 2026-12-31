import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, statSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildDashboardData, dashboardPage, embedJson, readBundle } from '../src/dashboard.mjs';
import { runDashboard } from '../src/actions.mjs';

const usage = (ts, credits) =>
  JSON.stringify({ timestamp: ts, payload: { type: 'usage_summary', promptTurnSummaries: [{ unit: 'credit', usage: credits }] } });
const ev = (ts, event, stage) => `**Timestamp**: ${ts}\n**Event**: ${event}\n**Stage**: ${stage}\n`;
const STATE = [
  '## Stage Progress',
  '- [x] workspace-scaffold — EXECUTE',
  '- [x] alpha — EXECUTE',
  '- [-] beta — EXECUTE',
  '- [ ] delta — EXECUTE',
  '- [ ] skipped — SKIP',
].join('\n');

function put(file, text) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
}

/** Two intents: i-1 with a state file (alpha done, beta running, delta planned), i-2 without one. */
function fixture() {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'asc-dashboard-')));
  const root = join(base, 'project');
  const sessionsRoot = join(base, 'kiro-sessions');
  const intents = join(root, 'aidlc', 'spaces', 'default', 'intents');
  put(join(intents, 'active-intent'), 'i-1\n');
  put(join(intents, 'intents.json'), JSON.stringify([{ dirName: 'i-1', scope: 'express' }, { dirName: 'i-2', scope: 'mvp' }]));
  put(join(intents, 'i-1', 'aidlc-state.md'), STATE);
  put(
    join(intents, 'i-1', 'audit', 'a.md'),
    [ev('2026-01-01T10:00:00Z', 'STAGE_STARTED', 'alpha'), ev('2026-01-01T10:10:00Z', 'STAGE_COMPLETED', 'alpha'), ev('2026-01-01T10:20:00Z', 'STAGE_STARTED', 'beta')].join('\n---\n'),
  );
  put(
    join(intents, 'i-2', 'audit', 'a.md'),
    [ev('2026-01-01T10:25:00Z', 'STAGE_STARTED', 'gamma'), ev('2026-01-01T10:40:00Z', 'STAGE_COMPLETED', 'gamma')].join('\n---\n'),
  );
  const s = join(sessionsRoot, 'ws', 's1');
  put(join(s, 'session.json'), JSON.stringify({ workspacePaths: [root] }));
  put(join(s, 'messages.jsonl'), [usage('2026-01-01T10:05:00.000Z', 1.5), usage('2026-01-01T10:15:00.000Z', 0.25), usage('2026-01-01T10:30:00.000Z', 2)].join('\n'));
  return { base, root, sessionsRoot, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}

const dataOf = (page) => JSON.parse(/<script id="dashboard-data" type="application\/json">(.*?)<\/script>/s.exec(page)[1]);
const RUN = { toolVersion: '9.9.9' };

// ---- Claude Code usage (BR5.1) ----
const claudeLine = (root, ts, id, model, usageObj) =>
  JSON.stringify({ type: 'assistant', sessionId: 'sc', cwd: root, timestamp: ts, message: { id, model, usage: usageObj } });
const U = (input, output) => ({ input_tokens: input, output_tokens: output, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 });

/** Adds Claude Code sessions of the fixture project: two priced records in alpha, one unpriced in gamma. */
function withClaude(f) {
  const claudeRoot = join(f.base, 'claude-projects');
  const name = f.root.replace(/[^A-Za-z0-9]/g, '-');
  put(
    join(claudeRoot, name, 'sc.jsonl'),
    [
      claudeLine(f.root, '2026-01-01T10:02:00Z', 'a1', 'claude-sonnet-4-5-x', U(1000, 100)),
      claudeLine(f.root, '2026-01-01T10:03:00Z', 'a2', 'claude-opus-4-5-x', U(2000, 200)),
      claudeLine(f.root, '2026-01-01T10:30:00Z', 'g1', 'claude-unknown-model', U(50, 50)),
    ].join('\n') + '\n',
  );
  return claudeRoot;
}

test('BR5.1/BR3.5: with both tools the data holds credits, tokens, exact dollars, models and the grand total per intent and stage', () => {
  const f = fixture();
  try {
    const claudeRoot = withClaude(f);
    const r = runDashboard({ startDir: f.root, sessionsRoot: f.sessionsRoot, claudeRoot, file: 'd.html', ...RUN });
    assert.equal(r.exitCode, 0, r.stderr);
    const d = dataOf(readFileSync(join(f.root, 'd.html'), 'utf8'));
    assert.deepEqual(d.tools, { kiro: true, claude: true });
    assert.equal(d.money.creditCost, 0.02);
    const [a, b] = d.intents;
    const alpha = a.stages.find((s) => s.stage === 'alpha');
    // sonnet 1000 x 3 + 100 x 15 = 4500; opus 2000 x 5 + 200 x 25 = 15000 (micro-dollars)
    assert.equal(alpha.tokens, 3300);
    assert.equal(alpha.claudePico, '19500000000');
    assert.equal(alpha.claudeDollars, 0.0195);
    assert.equal(alpha.totalPico, String(30000000000n + 19500000000n)); // 1.5 credits x 0.02 = 0.03 dollars
    assert.deepEqual(alpha.models.map((m) => [m.model, m.records, m.tokens]), [['claude-opus-4-5-x', 1, 2200], ['claude-sonnet-4-5-x', 1, 1100]]);
    assert.equal(alpha.partial, false);
    // a stage with no Claude Code record shows null (n/a), never 0
    const beta = a.stages.find((s) => s.stage === 'beta');
    assert.equal(beta.tokens, null);
    assert.equal(beta.claudeDollars, null);
    assert.deepEqual(beta.models, []);
    // the unpriced model keeps its tokens, has no dollars, and labels the intent and the totals partial
    const gamma = b.stages.find((s) => s.stage === 'gamma');
    assert.equal(gamma.tokens, 100);
    assert.equal(gamma.unpriced, 1);
    assert.equal(gamma.partial, true);
    assert.equal(b.partial, true);
    assert.equal(a.partial, false);
    assert.equal(d.totals.partial, true);
    assert.equal(d.totals.unpriced, 1);
    // the grand total is the sum of both tools, to the pico-dollar
    assert.equal(d.totals.tokens, a.tokens + b.tokens);
    assert.equal(BigInt(d.totals.totalPico), 75000000000n + BigInt(a.claudePico) + BigInt(b.claudePico));
    assert.match(d.costLine, /^Estimated cost: /);
  } finally {
    f.cleanup();
  }
});

test('BR3.4/BR5.1: a Claude Code only project has no Kiro figures in its tools and still totals dollars', () => {
  const f = fixture();
  try {
    const claudeRoot = withClaude(f);
    const r = runDashboard({ startDir: f.root, sessionsRoot: join(f.base, 'no-kiro'), claudeRoot, file: 'd.html', ...RUN });
    assert.equal(r.exitCode, 0, r.stderr);
    const d = dataOf(readFileSync(join(f.root, 'd.html'), 'utf8'));
    assert.deepEqual(d.tools, { kiro: false, claude: true });
    assert.equal(d.totals.credits, 0);
    assert.equal(BigInt(d.totals.totalPico), BigInt(d.totals.claudePico));
  } finally {
    f.cleanup();
  }
});

test('BR3.4: a Kiro only run carries no Claude Code figures and the total is credits at the credit cost', () => {
  const f = fixture();
  try {
    const r = runDashboard({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'd.html', ...RUN });
    assert.equal(r.exitCode, 0, r.stderr);
    const d = dataOf(readFileSync(join(f.root, 'd.html'), 'utf8'));
    assert.deepEqual(d.tools, { kiro: true, claude: false });
    assert.equal(d.totals.tokens, null);
    assert.equal(d.totals.claudePico, null);
    assert.equal(d.totals.totalPico, '75000000000'); // 3.75 credits x 0.02
    assert.equal(d.totals.partial, false);
    assert.doesNotMatch(d.explanationHtml, /About the Claude Code figures/);
  } finally {
    f.cleanup();
  }
});

test('BR5.3: with Claude Code data the explanation in the page has the part on the Claude Code figures', () => {
  const f = fixture();
  try {
    const claudeRoot = withClaude(f);
    const r = runDashboard({ startDir: f.root, sessionsRoot: f.sessionsRoot, claudeRoot, file: 'd.html', ...RUN });
    assert.equal(r.exitCode, 0, r.stderr);
    const d = dataOf(readFileSync(join(f.root, 'd.html'), 'utf8'));
    assert.match(d.explanationHtml, /<h3>About the Claude Code figures<\/h3>/);
    assert.match(d.explanationHtml, /as of 2026-12-30/);
    assert.match(d.explanationHtml, /prices/);
  } finally {
    f.cleanup();
  }
});

test('FR2/FR2.1/FR4/FR4.1/FR4.2/FR5: the data holds every intent with progress, stage states, figures and windows', () => {
  const f = fixture();
  try {
    const r = runDashboard({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'd.html', ...RUN });
    assert.equal(r.exitCode, 0, r.stderr);
    const d = dataOf(readFileSync(join(f.root, 'd.html'), 'utf8'));
    assert.equal(d.version, 2); // version 2 adds the Claude Code usage fields (BR5.1)
    assert.deepEqual(d.tool, { name: 'aidlc-stage-credits', version: '9.9.9' });
    assert.deepEqual(d.intents.map((i) => i.intent), ['i-1', 'i-2']);
    const [a, b] = d.intents;
    assert.equal(a.scope, 'express');
    assert.equal(b.scope, 'mvp');
    assert.deepEqual(a.progress.current, { stage: 'beta', state: 'current', label: 'in progress' });
    assert.equal(a.progress.percent, 33);
    assert.deepEqual(a.stages.map((s) => [s.stage, s.state]), [['alpha', 'done'], ['beta', 'current'], ['delta', 'planned']]);
    assert.equal(a.stages[0].credits, 1.5);
    assert.equal(typeof a.stages[0].noRate, 'boolean');
    assert.equal(typeof a.stages[0].clamped, 'boolean');
    assert.equal(typeof a.stages[0].adjManual, 'number');
    assert.equal(a.stages[0].multiplier, 1);
    assert.deepEqual(a.windows[0], { stage: 'alpha', start: '2026-01-01T10:00:00.000Z', end: '2026-01-01T10:10:00.000Z' });
    assert.deepEqual(b.progress, { available: false });
    assert.deepEqual(b.stages.map((s) => [s.stage, s.state, s.credits]), [['gamma', 'done', 2]]);
    // FR2.1 / FR5: the intents and what is outside any stage add up to the total.
    assert.equal(d.totals.intents, 2);
    assert.equal(d.totals.credits, 3.75);
    assert.equal(a.credits + b.credits + d.totals.outside, d.totals.credits);
    assert.equal(a.saved + b.saved, d.totals.saved);
    assert.match(d.explanationHtml, /<h2>/);
  } finally {
    f.cleanup();
  }
});

test('FR6: the snapshot time is the newest audit time', () => {
  const f = fixture();
  try {
    runDashboard({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'd.html', ...RUN });
    assert.equal(dataOf(readFileSync(join(f.root, 'd.html'), 'utf8')).snapshot, '2026-01-01T10:40:00.000Z');
  } finally {
    f.cleanup();
  }
});

test('NFR6: a hostile intent name cannot end the data block or run as script', () => {
  const evil = 'x</script><img src=x onerror=alert(1)>\u2028&';
  const empty = { total: { manual: 0, actual: 0, saved: 0, cocomo: 0 }, rows: [] };
  const data = buildDashboardData({
    totals: { rows: [], outside: 0, total: 0 },
    hours: empty,
    audits: [{ intent: evil, text: ev('2026-01-01T10:00:00Z', 'STAGE_STARTED', 'a') }],
    scopes: new Map(),
    levels: new Map(),
    progress: new Map(),
    headline: '</script>',
    summary: '',
    explanation: '<h2>ok</h2>',
    toolVersion: '1',
  });
  const page = dashboardPage(data, { js: 'var a="</SCRIPT><!--";', css: 'a{}/*</style>*/' });
  const blocks = page.match(/<script/g);
  assert.equal(blocks.length, 2, 'the data block and the app script, nothing else');
  assert.equal(page.match(/<\/script>/g).length, 2);
  assert.doesNotMatch(page, /<img/);
  assert.doesNotMatch(page, /[\u2028\u2029]/);
  assert.equal(dataOf(page).intents[0].intent, evil, 'the name comes back unchanged');
  assert.equal(embedJson({ a: '<>&' }), '{"a":"\\u003c\\u003e\\u0026"}');
  assert.equal(page.match(/<\/style>/g).length, 1);
});

test('NFR1/NFR7: same input gives the same bytes; the page loads nothing from outside and has no eval', () => {
  const f = fixture();
  try {
    runDashboard({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'one.html', ...RUN });
    runDashboard({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'two.html', ...RUN });
    const one = readFileSync(join(f.root, 'one.html'), 'utf8');
    assert.equal(one, readFileSync(join(f.root, 'two.html'), 'utf8'));
    // Resource loads, not the substring "http": React's namespace strings and error links are inert text.
    for (const re of [/<link\b/i, /<script[^>]*\ssrc=/i, /<img\b/i, /url\(\s*['"]?https?:/i, /@import/i, /\bfetch\(/, /XMLHttpRequest/, /WebSocket/, /\beval\(/, /new Function/, /\bimport\(/]) {
      assert.doesNotMatch(one, re, String(re));
    }
    assert.match(one, /^<!doctype html>\n<html lang="en">/);
  } finally {
    f.cleanup();
  }
});

test('FR7/NFR2: the built app files exist and are not empty', () => {
  for (const name of ['app.js', 'app.css']) {
    const size = statSync(new URL(`../dashboard/dist/${name}`, import.meta.url)).size;
    assert.ok(size > 1000, `${name} is ${size} bytes`);
  }
  const b = readBundle();
  assert.equal(b.error, undefined);
  assert.ok(b.js.length > 0 && b.css.length > 0);
});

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

test('FR2/FR2.1/FR4/FR4.1/FR4.2/FR5: the data holds every intent with progress, stage states, figures and windows', () => {
  const f = fixture();
  try {
    const r = runDashboard({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'd.html', ...RUN });
    assert.equal(r.exitCode, 0, r.stderr);
    const d = dataOf(readFileSync(join(f.root, 'd.html'), 'utf8'));
    assert.equal(d.version, 1);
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

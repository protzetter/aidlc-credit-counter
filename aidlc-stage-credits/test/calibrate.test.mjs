import test from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runCalibrate, runReport } from '../src/actions.mjs';
import { main } from '../src/cli.mjs';
import { cocomoHours } from '../src/cocomo.mjs';
import { loadRates } from '../src/rates.mjs';

// Two intents in two scopes: i-1 (poc) writes 100 lines, i-2 (express) writes 300 lines.
const audit = (stage, a, b) =>
  [
    `**Timestamp**: ${a}\n**Event**: STAGE_STARTED\n**Stage**: ${stage}\n`,
    `**Timestamp**: ${b}\n**Event**: STAGE_COMPLETED\n**Stage**: ${stage}\n`,
  ].join('\n---\n');
const call = (id, ts, path, n) =>
  JSON.stringify({ timestamp: ts, payload: { type: 'tool_call', toolCallId: id, toolName: 'fs_write', args: { path, text: 'x\n'.repeat(n) } } });
const usage = (ts, credits) =>
  JSON.stringify({ timestamp: ts, payload: { type: 'usage_summary', promptTurnSummaries: [{ unit: 'credit', usage: credits }] } });
const RATES = JSON.stringify({ poc: { default: 2 }, express: { default: 5 } });

function put(file, text) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
}

function fixture({ writes = true, scopes = true } = {}) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'asc-calibrate-')));
  const root = join(base, 'project');
  const sessionsRoot = join(base, 'kiro-sessions');
  const intents = join(root, 'aidlc', 'spaces', 'default', 'intents');
  put(join(intents, 'active-intent'), 'i-1\n');
  put(join(intents, 'i-1', 'audit', 'a.md'), audit('alpha', '2026-01-01T10:00:00Z', '2026-01-01T10:10:00Z'));
  put(join(intents, 'i-2', 'audit', 'a.md'), audit('gamma', '2026-01-01T10:20:00Z', '2026-01-01T10:40:00Z'));
  if (scopes) put(join(intents, 'intents.json'), JSON.stringify([{ dirName: 'i-1', scope: 'poc' }, { dirName: 'i-2', scope: 'express' }]));
  const s = join(sessionsRoot, 'ws', 's1');
  put(join(s, 'session.json'), JSON.stringify({ workspacePaths: [root] }));
  const lines = [usage('2026-01-01T10:05:00.000Z', 1)];
  if (writes) {
    lines.push(call('w1', '2026-01-01T10:05:00.000Z', join(root, 'src', 'a.js'), 100));
    lines.push(call('w2', '2026-01-01T10:30:00.000Z', join(root, 'src', 'b.js'), 300));
  }
  put(join(s, 'messages.jsonl'), lines.join('\n'));
  put(join(root, 'rates.json'), RATES);
  return { base, root, sessionsRoot, project: join(root, 'aidlc', 'stage-credits-rates.json'), cleanup: () => rmSync(base, { recursive: true, force: true }) };
}

const FACTOR_POC = 2 / cocomoHours(100);
const FACTOR_EXPRESS = 5 / cocomoHours(300);
const run = (f, extra = {}) => runCalibrate({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'rates.json', ...extra });
// manual h and cocomo h of every intent subtotal row of a report, by intent order. The total dollars
// column (BR3.1), second after the Kiro credits, is left out so the figure columns keep their places.
function subtotals(text) {
  return text
    .split('\n')
    .filter((l) => /^\s+subtotal\s/.test(l))
    .map((l) => l.trim().split(/\s+/).slice(1).filter((_, i) => i !== 1).map((c) => (c === 'n/a' ? null : Number(c))));
}

test('FR3.1/FR3.2: one factor per scope = sum manual / sum uncalibrated cocomo; lines per hour; few-intents note', () => {
  const f = fixture();
  try {
    const r = run(f);
    assert.equal(r.exitCode, 0);
    assert.match(r.stdout, new RegExp(`^express +1 +300 +5\\.00 +${cocomoHours(300).toFixed(2)} +${FACTOR_EXPRESS.toFixed(3)} +60\\.0$`, 'm'));
    assert.match(r.stdout, new RegExp(`^poc +1 +100 +2\\.00 +${cocomoHours(100).toFixed(2)} +${FACTOR_POC.toFixed(3)} +50\\.0$`, 'm'));
    assert.match(r.stdout, /^- poc: i-1$/m);
    assert.match(r.stdout, /Note: poc rests on one intent; its factor is unreliable\./);
  } finally {
    f.cleanup();
  }
});

test('FR3.3: without --yes nothing is written and the output says what would be written and where', () => {
  const f = fixture();
  try {
    const r = runCalibrate({ startDir: f.root, sessionsRoot: f.sessionsRoot });
    assert.equal(r.exitCode, 0);
    assert.equal(existsSync(f.project), false);
    assert.ok(r.stdout.includes(`With --yes this would write cocomo.factors to ${f.project}.`));
  } finally {
    f.cleanup();
  }
});

test('FR3.4: --yes creates the project rates file with only cocomo, built-in hours stay, report cocomo h equals manual h per scope', () => {
  const f = fixture();
  try {
    const r = runCalibrate({ startDir: f.root, sessionsRoot: f.sessionsRoot, yes: true });
    assert.equal(r.exitCode, 0);
    assert.ok(r.stdout.includes(`Written: cocomo.factors in ${f.project}`));
    const written = JSON.parse(readFileSync(f.project, 'utf8'));
    assert.deepEqual(Object.keys(written), ['cocomo']);
    assert.deepEqual(Object.keys(written.cocomo), ['factors']);
    assert.ok(written.cocomo.factors.poc > 0 && Number.isFinite(written.cocomo.factors.poc));
    const loaded = loadRates({ projectDir: f.root });
    assert.equal(loaded.builtInHours, true);
    // The built-in hours decide the manual figure; after calibration cocomo h equals it per intent.
    const rep = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot });
    assert.equal(rep.exitCode, 0);
    for (const [, manual, , , , cocomo] of subtotals(rep.stdout).map((c) => c)) {
      if (cocomo !== null && manual > 0) assert.ok(Math.abs(cocomo - manual) < 0.01, `${cocomo} vs ${manual}`);
    }
  } finally {
    f.cleanup();
  }
});

test('FR3.4/NFR2: with the rates in effect, report cocomo h equals manual h, and a rerun gives the same file', () => {
  const f = fixture();
  try {
    const a = run(f, { yes: true });
    assert.equal(a.exitCode, 0);
    const first = readFileSync(join(f.root, 'rates.json'), 'utf8');
    const rep = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'rates.json' });
    const rows = subtotals(rep.stdout);
    assert.equal(rows.length, 2);
    for (const [, manual, , , , cocomo] of rows) assert.ok(Math.abs(cocomo - manual) < 0.01, `${cocomo} vs ${manual}`);
    // A rerun fits from uncalibrated figures: same factors, same bytes (no compounding).
    const b = run(f, { yes: true });
    assert.equal(readFileSync(join(f.root, 'rates.json'), 'utf8'), first);
    assert.equal(a.stdout.split('\n').slice(0, 6).join('\n'), b.stdout.split('\n').slice(0, 6).join('\n'));
  } finally {
    f.cleanup();
  }
});

test('FR3.4: every other key and hand-set scopes stay; computed scopes are replaced', () => {
  const f = fixture();
  try {
    put(
      join(f.root, 'rates.json'),
      JSON.stringify({ poc: { default: 2 }, express: { default: 5 }, assistant: 'my-ai', cocomo: { a: 3, scale: { PREC: 'low' }, factors: { mvp: 0.9, poc: 9 } } }),
    );
    const r = run(f, { yes: true });
    assert.equal(r.exitCode, 0);
    const w = JSON.parse(readFileSync(join(f.root, 'rates.json'), 'utf8'));
    assert.equal(w.assistant, 'my-ai');
    assert.deepEqual(w.express, { default: 5 });
    assert.equal(w.cocomo.a, 3);
    assert.deepEqual(w.cocomo.scale, { PREC: 'low' });
    assert.equal(w.cocomo.factors.mvp, 0.9);
    assert.notEqual(w.cocomo.factors.poc, 9);
    assert.ok(w.cocomo.factors.express > 0);
    assert.equal(existsSync(f.project), false);
  } finally {
    f.cleanup();
  }
});

test('FR3.5: nothing to calibrate exits 1 and writes nothing', () => {
  const f = fixture({ writes: false });
  try {
    const r = run(f, { yes: true });
    assert.equal(r.exitCode, 1);
    assert.match(r.stderr, /Nothing can be calibrated/);
    assert.equal(readFileSync(join(f.root, 'rates.json'), 'utf8'), RATES);
    assert.equal(existsSync(f.project), false);
  } finally {
    f.cleanup();
  }
});

test('FR3.6: a bad rates file, no project and no Kiro data fail as report does', () => {
  const f = fixture();
  try {
    put(join(f.root, 'bad.json'), '{ not json');
    const a = runCalibrate({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'bad.json' });
    const b = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'bad.json' });
    assert.equal(a.exitCode, 1);
    assert.equal(a.stderr, b.stderr);
    const c = runCalibrate({ startDir: f.base, sessionsRoot: f.sessionsRoot });
    assert.equal(c.stderr, runReport({ startDir: f.base, sessionsRoot: f.sessionsRoot }).stderr);
    const d = runCalibrate({ startDir: f.root, sessionsRoot: join(f.base, 'none') });
    assert.equal(d.stderr, runReport({ startDir: f.root, sessionsRoot: join(f.base, 'none') }).stderr);
  } finally {
    f.cleanup();
  }
});

test('FR3.4/NFR5: a failed write leaves the old file whole', (t) => {
  if (process.getuid && process.getuid() === 0) return t.skip('root can write anywhere');
  const f = fixture();
  try {
    const dir = join(f.root, 'locked');
    put(join(dir, 'rates.json'), RATES);
    chmodSync(dir, 0o555);
    const r = runCalibrate({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'locked/rates.json', yes: true });
    chmodSync(dir, 0o755);
    assert.equal(r.exitCode, 1);
    assert.match(r.stderr, /Cannot write/);
    assert.equal(readFileSync(join(dir, 'rates.json'), 'utf8'), RATES);
  } finally {
    f.cleanup();
  }
});

test('FR1.3/FR4.1/FR4.4: a factor scales cocomo h per scope; other scopes, the headline and manual h do not change', () => {
  const f = fixture();
  try {
    const plain = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'rates.json' });
    put(join(f.root, 'cal.json'), JSON.stringify({ poc: { default: 2 }, express: { default: 5 }, cocomo: { factors: { poc: 0.5 } } }));
    const cal = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'cal.json' });
    const [p1, p2] = subtotals(plain.stdout);
    const [c1, c2] = subtotals(cal.stdout);
    assert.ok(Math.abs(c1[5] - p1[5] * 0.5) < 0.01);
    assert.equal(c2[5], p2[5]);
    assert.equal(c1[1], p1[1]);
    assert.equal(cal.stdout.split('\n')[0], plain.stdout.split('\n')[0]);
  } finally {
    f.cleanup();
  }
});

test('FR4.2: with calibration settings the explanation shows lines setting, factors and lines per hour; without them it is unchanged', () => {
  const f = fixture();
  try {
    const plain = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'rates.json' });
    assert.doesNotMatch(plain.stdout, /lines per hour|Calibration|calibration factor/);
    put(join(f.root, 'cal.json'), JSON.stringify({ poc: { default: 2 }, express: { default: 5 }, cocomo: { factors: { poc: 0.5 }, lines: 'net' } }));
    const cal = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'cal.json' });
    assert.match(cal.stdout, /lines counted net\./);
    assert.match(cal.stdout, /Calibration factors: poc 0\.500; every other scope factor 1 \(not calibrated\)\./);
    assert.match(cal.stdout, /x the\s+scope's\s+calibration\s+factor/);
    const joined = cal.stdout.replace(/\n {2}/g, ' '); // the lines of the block wrap at 100 characters
    assert.match(joined, /- i-1: .*COCOMO hours: [\d.]+ \(factor 0\.500, [\d.]+ lines per hour\)/);
    assert.match(joined, /- i-2: .*\(factor 1\.000, [\d.]+ lines per hour\)/);
  } finally {
    f.cleanup();
  }
});

test('FR4.3: combine notes calibration only when the rates in effect are calibrated', async () => {
  const { explainModel, explainText } = await import('../src/explain.mjs');
  const mk = (calibrated) =>
    explainText(explainModel({ kind: 'combine', hoursSource: { kind: 'built-in' }, adjustments: 'file', rows: [], calibrated }));
  assert.match(mk(true), /may be calibrated differently per person/);
  assert.doesNotMatch(mk(false), /calibrated differently/);
});

test('FR3.1: the calibrate action is parsed with --rates-file and --yes; unknown options are refused', () => {
  const f = fixture();
  try {
    const env = { cwd: f.root, sessionsRoot: f.sessionsRoot };
    const ok = main(['calibrate', '--rates-file', 'rates.json'], env);
    assert.equal(ok.exitCode, 0);
    assert.match(ok.stdout, /Nothing written/);
    const bad = main(['calibrate', '--bogus'], env);
    assert.equal(bad.exitCode, 1);
    assert.match(bad.stderr, /Unknown option: --bogus/);
    assert.match(bad.stderr, /calibrate \[--rates-file <path>\] \[--yes\]/);
  } finally {
    f.cleanup();
  }
});

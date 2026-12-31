import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, statSync, rmSync, realpathSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runReport, runExport, runCombine, runArtifacts, runAdjust, runDashboard } from '../src/actions.mjs';
import { parseExport } from '../src/exportfile.mjs';
import { cocomoHours } from '../src/cocomo.mjs';

const NOW = Date.parse('2026-01-01T11:00:00Z');
const AUDIT = [
  '**Timestamp**: 2026-01-01T10:00:00Z\n**Event**: STAGE_STARTED\n**Stage**: alpha\n',
  '**Timestamp**: 2026-01-01T10:10:00Z\n**Event**: STAGE_COMPLETED\n**Stage**: alpha\n',
  '**Timestamp**: 2026-01-01T10:20:00Z\n**Event**: STAGE_STARTED\n**Stage**: beta\n',
].join('\n---\n');
const usage = (ts, credits) =>
  JSON.stringify({
    timestamp: ts,
    payload: { type: 'usage_summary', promptTurnSummaries: [{ unit: 'credit', usage: credits }] },
  });

function put(file, text) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
}

/** A fake project and a fake Kiro sessions folder; `parts` leaves out what a test wants missing. */
function fixture(parts = {}) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'asc-actions-')));
  const root = join(base, 'project');
  const sessionsRoot = join(base, 'kiro-sessions');
  mkdirSync(join(root, 'aidlc'), { recursive: true });
  if (!parts.noIntent) put(join(root, 'aidlc', 'spaces', 'default', 'intents', 'active-intent'), 'i-1\n');
  if (!parts.noAudit) put(join(root, 'aidlc', 'spaces', 'default', 'intents', 'i-1', 'audit', 'a.md'), AUDIT);
  else mkdirSync(join(root, 'aidlc', 'spaces', 'default', 'intents', 'i-1', 'audit'), { recursive: true });
  if (!parts.noSessionsRoot) {
    mkdirSync(sessionsRoot, { recursive: true });
    if (!parts.noSession) {
      const s = join(sessionsRoot, 'ws', 's1');
      put(join(s, 'session.json'), JSON.stringify({ workspacePaths: [root] }));
      put(
        join(s, 'messages.jsonl'),
        [
          usage('2026-01-01T10:05:00.000Z', 1.5),
          usage('2026-01-01T10:15:00.000Z', 0.25),
          usage('2026-01-01T10:30:00.000Z', 2),
        ].join('\n'),
      );
    }
  }
  return { base, root, sessionsRoot, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}

function snapshot(dir) {
  const out = {};
  for (const rel of readdirSync(dir, { recursive: true })) {
    const p = join(dir, rel);
    if (statSync(p).isFile()) out[rel.split('\\').join('/')] = readFileSync(p, 'utf8');
  }
  return out;
}

test('FR1: report prints one combined table for all intents and exits 0', () => {
  const f = fixture();
  try {
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot });
    assert.equal(r.exitCode, 0);
    assert.equal(r.stderr, '');
    assert.match(r.stdout, /\nIntents: 1 {3}Sessions: 1 {3}Credit records: 3\n/);
    assert.match(r.stdout, /i-1 \(no complexity\)\s+alpha\s+1\.500/);
    // beta is still open: with no `now`, it ends at the audit's last time, so its record is outside.
    assert.match(r.stdout, /^ +beta +0\.000 /m);
    assert.match(r.stdout, /^ +subtotal +1\.500 /m);
    assert.match(r.stdout, /outside any stage\s+2\.250/);
    assert.match(r.stdout, /TOTAL\s+3\.750/);
  } finally {
    f.cleanup();
  }
});

/** Adds a second intent with its own audit and records on top of the fixture. */
function addSecondIntent(f, { withAudit = true } = {}) {
  const dir = join(f.root, 'aidlc', 'spaces', 'default', 'intents', 'i-2');
  mkdirSync(dir, { recursive: true });
  if (withAudit) {
    put(
      join(dir, 'audit', 'a.md'),
      [
        '**Timestamp**: 2026-01-01T10:25:00Z\n**Event**: STAGE_STARTED\n**Stage**: gamma\n',
        '**Timestamp**: 2026-01-01T10:40:00Z\n**Event**: STAGE_COMPLETED\n**Stage**: gamma\n',
      ].join('\n---\n'),
    );
  }
}

test('FR1/FR2: all intents by default; --intent narrows; the intents option is repeatable', () => {
  const f = fixture();
  try {
    addSecondIntent(f);
    const all = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot });
    assert.match(all.stdout, /\nIntents: 2 /);
    assert.match(all.stdout, /i-1 \(no complexity\)\s+alpha\s+1\.500/);
    assert.match(all.stdout, /i-2 \(no complexity\)\s+gamma\s+2\.000/);
    assert.match(all.stdout, /^ +subtotal +2\.000 /m);
    assert.match(all.stdout, /outside any stage\s+0\.250/);
    assert.match(all.stdout, /TOTAL\s+3\.750/);

    const one = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, intents: ['i-2'] });
    assert.match(one.stdout, /\nIntents: 1 /);
    assert.doesNotMatch(one.stdout, /i-1/);
    assert.match(one.stdout, /i-2 \(no complexity\)\s+gamma\s+2\.000/);

    const both = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, intents: ['i-2', 'i-1'] });
    assert.match(both.stdout, /\nIntents: 2 /);
    // the listed order of the intents, not the order of the options
    assert.ok(both.stdout.indexOf('i-1') < both.stdout.indexOf('i-2'));
  } finally {
    f.cleanup();
  }
});

test('FR1.2: an unknown intent stops with its name and the intents that exist, exit 1', () => {
  const f = fixture();
  try {
    addSecondIntent(f);
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, intents: ['nope'] });
    assert.equal(r.exitCode, 1);
    assert.equal(r.stdout, '');
    assert.equal(r.stderr, 'Unknown intent: nope. Intents that exist: i-1, i-2.');
  } finally {
    f.cleanup();
  }
});

test('FR1.3: an intent with no audit file is left out with one warning; exit stays 0', () => {
  const f = fixture();
  try {
    addSecondIntent(f, { withAudit: false });
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot });
    assert.equal(r.exitCode, 0);
    assert.equal(r.stderr, 'Warning: intent i-2 has no audit file and is left out.');
    assert.match(r.stdout, /\nIntents: 1 /);
    assert.doesNotMatch(r.stdout, /i-2/);
  } finally {
    f.cleanup();
  }
});

test('FR1: no intent at all stops with a message and exit 1', () => {
  const f = fixture({ noAudit: true });
  try {
    rmSync(join(f.root, 'aidlc', 'spaces'), { recursive: true, force: true });
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot });
    assert.equal(r.exitCode, 1);
    assert.match(r.stderr, /^No AI-DLC intents found in /);
  } finally {
    f.cleanup();
  }
});

test('FR6.2/BR2.1: no sessions folder stops with message and exit 1', () => {
  const f = fixture({ noSessionsRoot: true });
  try {
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, now: NOW });
    assert.equal(r.exitCode, 1);
    // BR3.8: with neither tool present the message names both folders.
    assert.equal(r.stderr, `No usage found for ${f.root}. Looked for Kiro sessions in ${f.sessionsRoot} and Claude Code sessions in (no folder given).`);
  } finally {
    f.cleanup();
  }
});

test('FR1: report needs no active intent', () => {
  const f = fixture({ noIntent: true });
  try {
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, now: NOW });
    assert.equal(r.exitCode, 0);
    assert.match(r.stdout, /TOTAL\s+3\.750/);
    // export still needs it
    const e = runExport({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'o.json', person: 'a', now: NOW, toolVersion: '1' });
    assert.equal(e.exitCode, 1);
    assert.match(e.stderr, /^No active AI-DLC intent found at /);
  } finally {
    f.cleanup();
  }
});

test('FR6.2/BR2.1: no audit file for any intent stops with message and exit 1', () => {
  const f = fixture({ noAudit: true });
  try {
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, now: NOW });
    assert.equal(r.exitCode, 1);
    assert.equal(
      r.stderr,
      `No audit file found for any intent in ${join(f.root, 'aidlc', 'spaces', 'default', 'intents')}.`,
    );
  } finally {
    f.cleanup();
  }
});


test('FR6.2/BR2.1: no session for the project stops with message and exit 1', () => {
  const f = fixture({ noSession: true });
  try {
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, now: NOW });
    assert.equal(r.exitCode, 1);
    // BR3.8: with neither tool present the message names both folders.
    assert.equal(r.stderr, `No usage found for ${f.root}. Looked for Kiro sessions in ${f.sessionsRoot} and Claude Code sessions in (no folder given).`);
  } finally {
    f.cleanup();
  }
});

test('FR6.2/BR1.3: no AI-DLC project above the folder stops with message and exit 1', () => {
  const f = fixture();
  try {
    const empty = join(f.base, 'plain');
    mkdirSync(empty);
    const r = runReport({ startDir: empty, sessionsRoot: f.sessionsRoot, now: NOW });
    assert.equal(r.exitCode, 1);
    assert.equal(r.stderr, `No AI-DLC project found at or above ${empty}.`);
  } finally {
    f.cleanup();
  }
});

test('FR2.2: report works from a subfolder of the project', () => {
  const f = fixture();
  try {
    const sub = join(f.root, 'src', 'deep');
    mkdirSync(sub, { recursive: true });
    const r = runReport({ startDir: sub, sessionsRoot: f.sessionsRoot, now: NOW });
    assert.equal(r.exitCode, 0);
    assert.match(r.stdout, /TOTAL\s+3\.750/);
  } finally {
    f.cleanup();
  }
});

test('FR3.1/BR3.1/BR8.1: export writes only the named file; report and combine write nothing', () => {
  const f = fixture();
  try {
    const before = snapshot(f.base);
    runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, now: NOW });
    assert.deepEqual(snapshot(f.base), before, 'report changed files');

    const r = runExport({
      startDir: f.root,
      sessionsRoot: f.sessionsRoot,
      file: 'out.json',
      person: ' ana ',
      now: NOW,
      toolVersion: '1.0.0',
    });
    assert.equal(r.exitCode, 0);
    assert.match(r.stdout, /TOTAL\s+3\.750/);
    const after = snapshot(f.base);
    const added = Object.keys(after).filter((k) => !(k in before));
    assert.deepEqual(added, ['project/out.json']);
    for (const k of Object.keys(before)) assert.equal(after[k], before[k], `${k} changed`);
    const exp = parseExport(after['project/out.json']).export;
    assert.equal(exp.person, 'ana');
    assert.equal(exp.intent, 'i-1');
    assert.equal(exp.exported_at, '2026-01-01T11:00:00.000Z');
    // Version 6 (BR4.1): every stage also carries its Claude Code figures, null when there are none.
    assert.deepEqual(exp.stages, [
      { stage: 'alpha', credits: 1.5, elapsed_hours: 600000 / 3600000, multiplier: 1, cocomo_hours: null, claude: null },
      { stage: 'beta', credits: 2, elapsed_hours: 0, multiplier: 1, cocomo_hours: null, claude: null },
    ]);
    assert.equal(exp.outside, 0.25);

    const snap2 = snapshot(f.base);
    const c = runCombine({ startDir: f.root, files: ['out.json'] });
    assert.equal(c.exitCode, 0);
    assert.deepEqual(snapshot(f.base), snap2, 'combine changed files');
  } finally {
    f.cleanup();
  }
});

test('FR3.1: the export format follows the file ending (.csv)', () => {
  const f = fixture();
  try {
    const r = runExport({
      startDir: f.root,
      sessionsRoot: f.sessionsRoot,
      file: 'out.csv',
      person: 'ana',
      now: NOW,
      toolVersion: '1.0.0',
    });
    assert.equal(r.exitCode, 0);
    const text = readFileSync(join(f.root, 'out.csv'), 'utf8');
    assert.match(text, /^format_version,tool_version,person,intent,scope,complexity,exported_at,kind,stage,credits,elapsed_hours,multiplier,cocomo_hours,credit_cost,prices_as_of,claude_tokens,claude_cache_read_tokens,claude_pico_dollars,claude_unpriced_records,claude_incomplete_records\n/);
    assert.match(text, /,outside,,0\.25,,,,0\.02,[0-9-]+,,,,,\n$/);
  } finally {
    f.cleanup();
  }
});

test('BR3.1: export refuses an existing file without --force and replaces it with --force', () => {
  const f = fixture();
  try {
    put(join(f.root, 'out.json'), 'OLD');
    const args = { startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'out.json', person: 'ana', now: NOW, toolVersion: '1.0.0' };
    const r = runExport(args);
    assert.equal(r.exitCode, 1);
    assert.equal(r.stderr, 'out.json exists; use --force to replace it.');
    assert.equal(readFileSync(join(f.root, 'out.json'), 'utf8'), 'OLD');
    const r2 = runExport({ ...args, force: true });
    assert.equal(r2.exitCode, 0);
    assert.ok(parseExport(readFileSync(join(f.root, 'out.json'), 'utf8')).export);
  } finally {
    f.cleanup();
  }
});

test('BR3.2/BR3.3: export refuses a wrong file ending and an empty person, and writes nothing', () => {
  const f = fixture();
  try {
    const before = snapshot(f.base);
    const base = { startDir: f.root, sessionsRoot: f.sessionsRoot, now: NOW, toolVersion: '1.0.0' };
    const a = runExport({ ...base, file: 'out.txt', person: 'ana' });
    assert.equal(a.exitCode, 1);
    assert.equal(a.stderr, 'Export file must end in .json or .csv.');
    const b = runExport({ ...base, file: 'out.json', person: '   ' });
    assert.equal(b.exitCode, 1);
    assert.equal(b.stderr, 'Person name is empty.');
    const c = runExport({ ...base, file: 'out.json', defaultPerson: 'whoami' });
    assert.equal(c.exitCode, 0);
    assert.equal(parseExport(readFileSync(join(f.root, 'out.json'), 'utf8')).export.person, 'whoami');
    rmSync(join(f.root, 'out.json'));
    assert.deepEqual(snapshot(f.base), before);
  } finally {
    f.cleanup();
  }
});

// ---- combine ----
function exportJson(person, intent, at, stages, outside = 0) {
  return JSON.stringify({
    format_version: 1,
    tool_version: '1.0.0',
    person,
    intent,
    exported_at: at,
    stages: Object.entries(stages).map(([stage, credits]) => ({ stage, credits })),
    outside,
  });
}

test('FR4/BR4.1: combine keeps the newest export per person and intent and lists the ignored', () => {
  const f = fixture();
  try {
    put(join(f.base, 'old.json'), exportJson('ana', 'i-1', '2026-01-01T09:00:00Z', { alpha: 100 }));
    put(join(f.base, 'new.json'), exportJson('ana', 'i-1', '2026-01-02T09:00:00Z', { alpha: 1 }));
    const r = runCombine({ startDir: f.base, files: ['old.json', 'new.json'] });
    assert.equal(r.exitCode, 0);
    assert.match(r.stdout, /alpha\s+ana\s+1\.000/);
    assert.doesNotMatch(r.stdout, /100\.000/);
    assert.match(r.stdout, /TEAM TOTAL\s+1\.000/);
    assert.match(r.stdout, /Ignored[^\n]*\n\s+old\.json \(newer: new\.json\)/);
  } finally {
    f.cleanup();
  }
});

test('BR4.1: on equal time the file path that sorts last counts', () => {
  const f = fixture();
  try {
    put(join(f.base, 'a.json'), exportJson('ana', 'i-1', '2026-01-01T09:00:00Z', { alpha: 1 }));
    put(join(f.base, 'b.json'), exportJson('ana', 'i-1', '2026-01-01T09:00:00Z', { alpha: 2 }));
    const r = runCombine({ startDir: f.base, files: ['b.json', 'a.json'] });
    assert.match(r.stdout, /alpha\s+ana\s+2\.000/);
    assert.match(r.stdout, /a\.json \(newer: b\.json\)/);
  } finally {
    f.cleanup();
  }
});

test('BR4.2/BR4.3: bad files are skipped with a warning and exit 2; all bad prints no report; none given is exit 1', () => {
  const f = fixture();
  try {
    put(join(f.base, 'good.json'), exportJson('ana', 'i-1', '2026-01-01T09:00:00Z', { alpha: 1 }));
    put(join(f.base, 'bad.json'), '{oops');
    put(join(f.base, 'empty.json'), '');
    const r = runCombine({ startDir: f.base, files: ['good.json', 'bad.json', 'empty.json', 'missing.json'] });
    assert.equal(r.exitCode, 2);
    assert.match(r.stdout, /alpha\s+ana\s+1\.000/);
    assert.match(r.stderr, /Warning: bad\.json skipped: it is not valid JSON/);
    assert.match(r.stderr, /Warning: empty\.json skipped: the file is empty/);
    assert.match(r.stderr, /Warning: missing\.json skipped: the file cannot be read/);

    const all = runCombine({ startDir: f.base, files: ['bad.json'] });
    assert.equal(all.exitCode, 2);
    assert.equal(all.stdout, '');
    assert.match(all.stderr, /bad\.json skipped/);

    const none = runCombine({ startDir: f.base, files: [] });
    assert.equal(none.exitCode, 1);
    assert.equal(none.stderr, 'No export files given.');
  } finally {
    f.cleanup();
  }
});

test('BR4.4/BR4.5/BR4.6: intents stay apart, names are exact, rows are ordered and filled with 0.000', () => {
  const f = fixture();
  try {
    put(join(f.base, 'bob.json'), exportJson('bob', 'i-1', '2026-01-01T09:00:00Z', { beta: 2, alpha: 1 }, 0.5));
    put(join(f.base, 'ana-lower.json'), exportJson('ana', 'i-1', '2026-01-01T09:00:00Z', { alpha: 3, gamma: 4 }, 0.25));
    put(join(f.base, 'ana-upper.json'), exportJson('Ana', 'i-1', '2026-01-01T09:00:00Z', { alpha: 10 }));
    put(join(f.base, 'other.json'), exportJson('ana', 'i-2', '2026-01-01T09:00:00Z', { zeta: 7 }));
    const r = runCombine({ startDir: f.base, files: ['bob.json', 'ana-lower.json', 'ana-upper.json', 'other.json'] });
    assert.equal(r.exitCode, 0);
    const [first, second] = r.stdout.split('\n\n');
    assert.match(first, /^Intent: i-1/);
    assert.match(second, /^Intent: i-2/);
    assert.doesNotMatch(second, /alpha/);
    const rows = first
      .split('\n')
      .map((l) => l.trim().split(/\s{2,}/))
      .filter((c) => c.length === 3 && /^\d+\.\d{3}$/.test(c[2]));
    assert.deepEqual(rows.map((c) => c.join('|')), [
      'alpha|Ana|10.000',
      'alpha|ana|3.000',
      'alpha|bob|1.000',
      'gamma|Ana|0.000',
      'gamma|ana|4.000',
      'gamma|bob|0.000',
      'beta|Ana|0.000',
      'beta|ana|0.000',
      'beta|bob|2.000',
      'outside a stage|Ana|0.000',
      'outside a stage|ana|0.250',
      'outside a stage|bob|0.500',
    ]);
    assert.match(first, /TEAM TOTAL\s+20\.750/);
    assert.match(second, /TEAM TOTAL\s+7\.000/);
  } finally {
    f.cleanup();
  }
});

// ---- content-adjusted hours ----
const RATES = JSON.stringify({ poc: { stages: { alpha: 4 } }, default: { default: 1 } });
const ADJ = (m) => JSON.stringify({ format_version: 1, intents: { 'i-1': { alpha: { multiplier: m, basis: ['x.md'] } } } });
function withAdjust(f, text) {
  put(join(f.root, 'aidlc', 'stage-credits-adjustments.json'), text);
  put(join(f.root, 'rates.json'), RATES);
  put(
    join(f.root, 'aidlc', 'spaces', 'default', 'intents', 'intents.json'),
    JSON.stringify([{ dirName: 'i-1', scope: 'poc' }]),
  );
}

test('FR5.1/FR7.1: report with an adjustments file shows the adjusted columns and headline', () => {
  const f = fixture();
  try {
    withAdjust(f, ADJ(1.5));
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'rates.json' });
    assert.equal(r.exitCode, 0);
    assert.match(r.stdout, /adjusted manual hours +COCOMO hours +adjusted saved hours/);
    assert.match(r.stdout, /alpha[^\n]* 4\.00 [^\n]* 6\.00 +n\/a +5\.83$/m);
    assert.match(r.stdout.split('\n')[0], /Adjusted: .* hours saved \(manual /);
  } finally {
    f.cleanup();
  }
});

test('FR3.3: --no-llm-adjust ignores an invalid adjustments file and uses multiplier 1', () => {
  const f = fixture();
  try {
    withAdjust(f, '{oops');
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'rates.json', noAdjust: true });
    assert.equal(r.exitCode, 0);
    assert.doesNotMatch(r.stdout + r.stderr, /not valid JSON|Adjustments file/);
    assert.match(r.stdout, /alpha[^\n]* 4\.00 [^\n]* 4\.00 +n\/a +3\.83$/m);
  } finally {
    f.cleanup();
  }
});

test('FR2.5: an invalid adjustments file exits 1 and names the file', () => {
  const f = fixture();
  try {
    withAdjust(f, '{oops');
    for (const run of [runReport, runExport]) {
      const r = run({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'rates.json', file: 'o.json', person: 'ana', toolVersion: '1' });
      assert.equal(r.exitCode, 1);
      assert.match(r.stderr, /Adjustments file aidlc\/stage-credits-adjustments\.json is not valid JSON/);
      assert.equal(r.stdout, '');
    }
  } finally {
    f.cleanup();
  }
});

test('FR6.1/FR1.1: export carries the clamped multiplier per stage', () => {
  const f = fixture();
  try {
    withAdjust(f, ADJ(9));
    const r = runExport({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'rates.json', file: 'o.json', person: 'ana', now: NOW, toolVersion: '1.5.0' });
    assert.equal(r.exitCode, 0);
    assert.match(r.stdout, /adjusted manual 17\.00/);
    const exp = parseExport(readFileSync(join(f.root, 'o.json'), 'utf8')).export;
    assert.equal(exp.format_version, 6);
    assert.deepEqual(exp.stages.map((s) => s.multiplier), [4, 1]);
    assert.doesNotMatch(readFileSync(join(f.root, 'o.json'), 'utf8'), /x\.md|basis/);
  } finally {
    f.cleanup();
  }
});

function combineFiles(t) {
  const e = (version, person, mult) =>
    JSON.stringify({
      format_version: version,
      tool_version: '1',
      person,
      intent: 'i',
      scope: 'poc',
      ...(version >= 3 ? { complexity: '' } : {}),
      exported_at: '2026-01-01T00:00:00Z',
      stages: [{ stage: 'alpha', credits: 1, elapsed_hours: 1, ...(version >= 4 ? { multiplier: mult } : {}) }],
      outside: 0,
    });
  put(join(t.root, 'a.json'), e(4, 'ana', 2));
  put(join(t.root, 'b.json'), e(3, 'bob', 0));
  put(join(t.root, 'rates.json'), JSON.stringify({ poc: { stages: { alpha: 10 } } }));
}

test('FR6.2: combine of a v4 and a v3 export shows adjusted figures, multiplier 1 for v3', () => {
  const f = fixture();
  try {
    combineFiles(f);
    const r = runCombine({ startDir: f.root, files: ['a.json', 'b.json'], ratesFile: 'rates.json' });
    assert.equal(r.exitCode, 0);
    assert.match(r.stdout, /adjusted manual hours +COCOMO hours +adjusted saved hours/);
    assert.match(r.stdout, /^i +ana +poc +no complexity +10\.00 +1\.00 +9\.00 +20\.00 +n\/a +19\.00$/m);
    assert.match(r.stdout, /^i +bob +poc +no complexity +10\.00 +1\.00 +9\.00 +10\.00 +n\/a +9\.00$/m);
    assert.match(r.stdout, /^ +TEAM TOTAL +20\.00 +2\.00 +18\.00 +30\.00 +n\/a +28\.00$/m);
    assert.match(r.stdout, /Adjusted: 28\.00 hours saved \(manual 30\.00 hours\)/);
  } finally {
    f.cleanup();
  }
});

test('FR6.3: combine with --no-llm-adjust uses multiplier 1', () => {
  const f = fixture();
  try {
    combineFiles(f);
    const r = runCombine({ startDir: f.root, files: ['a.json', 'b.json'], ratesFile: 'rates.json', noAdjust: true });
    assert.match(r.stdout, /^ +TEAM TOTAL +20\.00 +2\.00 +18\.00 +20\.00 +n\/a +18\.00$/m);
  } finally {
    f.cleanup();
  }
});

test('FR4.1/FR4.3/NFR5: artifacts lists stage files, says no readable artifact for an empty stage, writes nothing', () => {
  const f = fixture();
  try {
    put(join(f.root, 'aidlc', 'spaces', 'default', 'intents', 'i-1', 'inception', 'alpha', 'doc.md'), 'x');
    const before = snapshot(f.base);
    const r = runArtifacts({ startDir: f.root });
    assert.equal(r.exitCode, 0);
    assert.match(r.stdout, /^Intent: i-1$/m);
    assert.match(r.stdout, /Stage: alpha\n {2}files:\n {4}inception\/alpha\/doc\.md/);
    assert.match(r.stdout, /Stage: beta\n {2}no readable artifact/);
    assert.deepEqual(snapshot(f.base), before);
    assert.equal(runArtifacts({ startDir: f.root, intents: ['nope'] }).exitCode, 1);
  } finally {
    f.cleanup();
  }
});

test('FR2.3/NFR1: artifacts prints exactly the same text as before the evidence was split from the formatting', () => {
  const f = fixture();
  try {
    put(join(f.root, 'aidlc', 'spaces', 'default', 'intents', 'i-1', 'inception', 'alpha', 'doc.md'), 'x');
    const r = runArtifacts({ startDir: f.root });
    assert.equal(
      r.stdout,
      'Intent: i-1\nFolder: aidlc/spaces/default/intents/i-1\n\nStage: alpha\n  files:\n    inception/alpha/doc.md\n\nStage: beta\n  no readable artifact',
    );
  } finally {
    f.cleanup();
  }
});

// ---- adjust command (FR1 to FR6, NFR1, NFR5) ----

const FAKE = fileURLToPath(new URL('./fake-assistant.mjs', import.meta.url));
const INTENTS = (f) => join(f.root, 'aidlc', 'spaces', 'default', 'intents');
const ADJ_FILE = (f) => join(f.root, 'aidlc', 'stage-credits-adjustments.json');
const SECRET = 'SECRET-FILE-CONTENT';

/** Write a rates file whose assistant is the fake (as a list, so spaces in paths are safe). */
function useFake(f, mode, name = 'rates.json') {
  const marker = join(f.base, `marker-${mode.replace(/\W/g, '_')}.txt`);
  put(join(f.root, name), JSON.stringify({ default: { default: 6 }, assistant: [process.execPath, FAKE, mode, marker] }));
  return { ratesFile: name, marker };
}

/** The fixture plus a file in stage alpha and a second intent i-2 with one stage. */
function adjustFixture() {
  const f = fixture();
  put(join(INTENTS(f), 'i-1', 'inception', 'alpha', 'doc.md'), SECRET);
  put(
    join(INTENTS(f), 'i-2', 'audit', 'a.md'),
    '**Timestamp**: 2026-01-01T12:00:00Z\n**Event**: STAGE_STARTED\n**Stage**: gamma\n' +
      '\n---\n**Timestamp**: 2026-01-01T12:10:00Z\n**Event**: STAGE_COMPLETED\n**Stage**: gamma\n',
  );
  put(join(INTENTS(f), 'i-2', 'construction', 'gamma', 'plan.md'), SECRET);
  return f;
}

test('FR1.1/FR1.3/FR2.2/FR6.1: with --yes the fake assistant writes the stage multipliers and basis', () => {
  const f = adjustFixture();
  try {
    const { ratesFile, marker } = useFake(f, 'json:2');
    const r = runAdjust({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile, yes: true });
    assert.equal(r.exitCode, 0, r.stderr);
    assert.deepEqual(JSON.parse(readFileSync(ADJ_FILE(f), 'utf8')), {
      format_version: 1,
      intents: { 'i-1': { alpha: { multiplier: 2, basis: ['fake reason for alpha', 'second line'] } } },
    });
    assert.match(r.stdout, /Adjustments written to aidlc\/stage-credits-adjustments\.json/);
    assert.match(r.stdout, /Stages adjusted: 1; limited to the range: 0; skipped for no readable artifact: 1/);
    assert.match(r.stdout, / i-1 alpha: none -> 2 {2}fake reason for alpha/);
    assert.match(r.stdout, /`report` now shows the adjusted figures.*estimate/);
    const prompt = readFileSync(marker, 'utf8');
    assert.match(prompt, /^ {2}Stage: alpha$/m);
    assert.doesNotMatch(prompt, /Stage: beta/);
    assert.match(prompt, /rate-table manual hours: 6/);
    assert.match(prompt, /inception\/alpha\/doc\.md/);
    assert.doesNotMatch(prompt, new RegExp(SECRET));
    // the written file feeds report as before
    const rep = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, intents: ['i-1'], ratesFile });
    assert.match(rep.stdout, /Adjusted: -?\d+\.\d\d hours saved/);
    assert.doesNotMatch(rep.stderr, /Warning/);
  } finally {
    f.cleanup();
  }
});

test('FR4.2: without --yes it prints what would be sent, exits 0, starts nothing and writes nothing', () => {
  const f = adjustFixture();
  try {
    const { ratesFile, marker } = useFake(f, 'json');
    const before = snapshot(f.base);
    const r = runAdjust({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile });
    assert.equal(r.exitCode, 0);
    assert.match(r.stdout, /Adjust: 1 stage of 1 intent \(1 files, 0 changed files, 0 commits\); 1 skipped for no readable artifact\./);
    assert.match(r.stdout, /^ {2}i-1: alpha$/m);
    assert.match(r.stdout, /Assistant: .*fake-assistant\.mjs json .* \(from rates file rates\.json\)/);
    assert.match(r.stdout, /Run again with --yes/);
    assert.equal(existsSync(marker), false);
    assert.equal(existsSync(ADJ_FILE(f)), false);
    assert.deepEqual(snapshot(f.base), before);
  } finally {
    f.cleanup();
  }
});

test('FR1.2: --intent and --all choose the intents and an unknown intent is refused', () => {
  const f = adjustFixture();
  try {
    const { ratesFile } = useFake(f, 'json:1.5');
    const run = (extra) => runAdjust({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile, yes: true, ...extra });
    assert.equal(run({ intents: ['i-2'] }).exitCode, 0);
    assert.deepEqual(Object.keys(JSON.parse(readFileSync(ADJ_FILE(f), 'utf8')).intents), ['i-2']);
    assert.equal(run({ all: true }).exitCode, 0);
    assert.deepEqual(Object.keys(JSON.parse(readFileSync(ADJ_FILE(f), 'utf8')).intents), ['i-1', 'i-2']);
    const bad = run({ intents: ['nope'] });
    assert.equal(bad.exitCode, 1);
    assert.match(bad.stderr, /^Unknown intent: nope\./);
  } finally {
    f.cleanup();
  }
});

test('FR1.3: --adjust-file names the file written, and creates it when it does not exist', () => {
  const f = adjustFixture();
  try {
    const { ratesFile } = useFake(f, 'json');
    const r = runAdjust({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile, adjustFile: 'out/mine.json', yes: true });
    assert.equal(r.exitCode, 0, r.stderr);
    assert.equal(existsSync(join(f.root, 'out', 'mine.json')), true);
    assert.equal(existsSync(ADJ_FILE(f)), false);
  } finally {
    f.cleanup();
  }
});

test('FR3.1: with no assistant set it refuses and says how to set one', () => {
  const f = adjustFixture();
  try {
    const r = runAdjust({ startDir: f.root, sessionsRoot: f.sessionsRoot, yes: true });
    assert.equal(r.exitCode, 1);
    assert.match(r.stderr, /No assistant command is set\. Give one with --assistant <command>.*"assistant" entry/);
    assert.equal(existsSync(ADJ_FILE(f)), false);
  } finally {
    f.cleanup();
  }
});

test('FR3.1: the --assistant flag beats the assistant of the rates file', (t) => {
  if (process.execPath.includes(' ') || FAKE.includes(' ')) return t.skip('the flag form splits on spaces');
  const f = adjustFixture();
  try {
    put(join(f.root, 'rates.json'), JSON.stringify({ default: { default: 6 }, assistant: 'no-such-program-xyz' }));
    const marker = join(f.base, 'flag-marker.txt');
    const r = runAdjust({
      startDir: f.root,
      sessionsRoot: f.sessionsRoot,
      ratesFile: 'rates.json',
      assistant: `${process.execPath} ${FAKE} json:3 ${marker}`,
      yes: true,
    });
    assert.equal(r.exitCode, 0, r.stderr);
    assert.match(r.stdout, /\(from --assistant\)/);
    assert.equal(existsSync(marker), true);
    assert.equal(JSON.parse(readFileSync(ADJ_FILE(f), 'utf8')).intents['i-1'].alpha.multiplier, 3);
  } finally {
    f.cleanup();
  }
});

test('FR5.3: an invalid existing adjustments file stops it before the assistant starts and is left as it is', () => {
  const f = adjustFixture();
  try {
    const { ratesFile, marker } = useFake(f, 'json');
    put(ADJ_FILE(f), '{oops');
    const r = runAdjust({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile, yes: true });
    assert.equal(r.exitCode, 1);
    assert.match(r.stderr, /not valid JSON/);
    assert.equal(existsSync(marker), false);
    assert.equal(readFileSync(ADJ_FILE(f), 'utf8'), '{oops');
  } finally {
    f.cleanup();
  }
});

test('FR3.5: a bad reply, a failing assistant and a bad rates file write nothing and exit non-zero', () => {
  const f = adjustFixture();
  try {
    for (const mode of ['text', 'unknown', 'empty', 'fail']) {
      const { ratesFile } = useFake(f, mode);
      const r = runAdjust({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile, yes: true });
      assert.notEqual(r.exitCode, 0, mode);
      assert.notEqual(r.stderr, '', mode);
      assert.equal(existsSync(ADJ_FILE(f)), false, mode);
    }
    put(join(f.root, 'bad-rates.json'), '{oops');
    assert.match(runAdjust({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'bad-rates.json', yes: true }).stderr, /not valid JSON/);
  } finally {
    f.cleanup();
  }
});

test('FR3.2: --timeout stops an assistant that does not answer', () => {
  const f = adjustFixture();
  try {
    const { ratesFile } = useFake(f, 'sleep');
    const r = runAdjust({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile, timeout: 0.5, yes: true });
    assert.equal(r.exitCode, 1);
    assert.match(r.stderr, /did not answer within/);
    assert.equal(existsSync(ADJ_FILE(f)), false);
  } finally {
    f.cleanup();
  }
});

test('FR5.1/FR6.1/NFR2: hand-written entries stay, covered ones are replaced and limited ones are marked, bytes are stable', () => {
  const f = adjustFixture();
  try {
    const { ratesFile } = useFake(f, 'json:9');
    put(
      ADJ_FILE(f),
      JSON.stringify({
        format_version: 1,
        intents: {
          'i-1': { alpha: { multiplier: 3, basis: ['old'] }, beta: { multiplier: 0.5, basis: ['by hand'] } },
          'i-9': { zeta: { multiplier: 2 } },
        },
      }),
    );
    const run = () => runAdjust({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile, yes: true });
    const r = run();
    assert.equal(r.exitCode, 0, r.stderr);
    const first = readFileSync(ADJ_FILE(f), 'utf8');
    const file = JSON.parse(first);
    assert.equal(file.intents['i-1'].alpha.multiplier, 9);
    assert.deepEqual(file.intents['i-1'].beta, { multiplier: 0.5, basis: ['by hand'] });
    assert.deepEqual(file.intents['i-9'], { zeta: { multiplier: 2 } });
    assert.match(r.stdout, /limited to the range: 1/);
    assert.match(r.stdout, /i-1 alpha: 3 -> 9 \(limited to 4\)/);
    run();
    assert.equal(readFileSync(ADJ_FILE(f), 'utf8'), first);
  } finally {
    f.cleanup();
  }
});

test('FR4.1/NFR5: report, export, combine and artifacts start no program', () => {
  const f = adjustFixture();
  try {
    const { ratesFile, marker } = useFake(f, 'json');
    const exp = join(f.base, 'exp.json');
    assert.equal(runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile }).exitCode, 0);
    assert.equal(runExport({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: exp, person: 'p', now: NOW, toolVersion: '1', ratesFile }).exitCode, 0);
    assert.equal(runCombine({ startDir: f.root, files: [exp], ratesFile }).exitCode, 0);
    assert.equal(runArtifacts({ startDir: f.root, sessionsRoot: f.sessionsRoot }).exitCode, 0);
    assert.equal(existsSync(marker), false);
  } finally {
    f.cleanup();
  }
});

// ---- COCOMO II baseline (cocomo h) ----
const lines = (n) => 'x\n'.repeat(n);
const writeCall = (id, ts, path, text) =>
  JSON.stringify({ timestamp: ts, payload: { type: 'tool_call', toolCallId: id, toolName: 'fs_write', args: { path, text } } });

/** Adds file writes to the fixture session: 100 + 20 counted lines and 500 uncounted ones in alpha. */
function withWrites(f) {
  const file = join(f.sessionsRoot, 'ws', 's1', 'messages.jsonl');
  const extra = [
    writeCall('w1', '2026-01-01T10:02:00.000Z', join(f.root, 'src', 'a.js'), lines(100)),
    writeCall('w2', '2026-01-01T10:03:00.000Z', join(f.root, 'README.md'), lines(20)),
    writeCall('w3', '2026-01-01T10:04:00.000Z', join(f.root, 'aidlc', 'n.md'), lines(500)),
    writeCall('w4', '2026-01-01T10:05:00.000Z', join(f.root, '.kiro', 'k.md'), lines(500)),
  ];
  writeFileSync(file, `${readFileSync(file, 'utf8')}\n${extra.join('\n')}`);
}

test('FR2.1/FR2.2/FR4.1/FR4.2: a stage with counted lines shows its figure, others n/a, no count line', () => {
  const f = fixture();
  try {
    withWrites(f);
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot });
    assert.equal(r.exitCode, 0);
    const fig = cocomoHours(120).toFixed(2);
    assert.match(r.stdout, new RegExp(`alpha +1\\.500 .* ${fig.replace('.', '\\.')} +[\\d.-]+$`, 'm'));
    assert.match(r.stdout, /^ +beta +0\.000 .* n\/a +[\d.-]+$/m);
    assert.match(r.stdout, new RegExp(`^ +subtotal +1\\.500 .* ${fig.replace('.', '\\.')} +[\\d.-]+$`, 'm'));
    assert.match(r.stdout, new RegExp(`^ +TOTAL +[\\d.]+ .* ${fig.replace('.', '\\.')} +[\\d.-]+$`, 'm'));
    assert.doesNotMatch(r.stdout, /^\s*(\S+: )?COCOMO hours:/m);
    assert.equal(r.stdout, runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot }).stdout);
  } finally {
    f.cleanup();
  }
});

test('NFR1/FR4.3: the existing figures and the headline are the same with and without writes', () => {
  const f = fixture();
  try {
    // Drop the cocomo column and the count lines, collapse the padding: what is left is the old report.
    const old = (s) =>
      s
        .split('\n\nHow the hours are worked out:')[0]
        .split('\n')
        .filter((l) => !/^\s*(\S+: )?COCOMO hours:/.test(l))
        .map((l) => l.replace(/ +(n\/a|\d+\.\d\d)( +-?\d+\.\d\d)$/, '$2').replace(/ +/g, ' ').replace(/-{2,}/g, '-'))
        .join('\n');
    const before = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot });
    withWrites(f);
    const after = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot });
    assert.equal(after.stdout.split('\n')[0], before.stdout.split('\n')[0]);
    assert.equal(old(after.stdout), old(before.stdout));
  } finally {
    f.cleanup();
  }
});

test('FR3.1/FR3.4/FR3.5: a cocomo block in the project file is used; a bad one stops report and export with the file named', () => {
  const f = fixture();
  try {
    withWrites(f);
    const base = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot }).stdout;
    put(join(f.root, 'aidlc', 'stage-credits-rates.json'), JSON.stringify({ cocomo: { a: 5.88 } }));
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot });
    assert.equal(r.exitCode, 0);
    const fig = (cocomoHours(120) * 2).toFixed(2);
    assert.match(r.stdout, new RegExp(`^ +TOTAL +[\\d.]+ .* ${fig.replace('.', '\\.')} +[\\d.-]+$`, 'm'));
    assert.doesNotMatch(r.stdout, /^\s*(\S+: )?COCOMO hours:/m);
    // a file with only cocomo keeps the built-in hours rates
    assert.equal(r.stdout.split('\n')[0], base.split('\n')[0]);
    put(join(f.root, 'aidlc', 'stage-credits-rates.json'), JSON.stringify({ cocomo: { multipliers: { RELY: 'extra_high' } } }));
    for (const run of [runReport, runExport]) {
      const bad = run({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'o.json', person: 'ana', toolVersion: '1' });
      assert.equal(bad.exitCode, 1);
      assert.match(bad.stderr, /stage-credits-rates\.json: cocomo\.multipliers\.RELY has no value for rating "extra_high"/);
      assert.equal(bad.stdout, '');
    }
  } finally {
    f.cleanup();
  }
});

test('FR3.4: --rates-file replaces the project file cocomo block and the built-ins', () => {
  const f = fixture();
  try {
    withWrites(f);
    put(join(f.root, 'aidlc', 'stage-credits-rates.json'), JSON.stringify({ cocomo: { a: 5.88 } }));
    put(join(f.root, 'other.json'), JSON.stringify({ default: { default: 1 } }));
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'other.json' });
    const f1 = cocomoHours(120).toFixed(2).replace('.', '\\.');
    assert.match(r.stdout, new RegExp(`^ +TOTAL +[\\d.]+ .* ${f1} +[\\d.-]+$`, 'm'));
    assert.doesNotMatch(r.stdout, /^\s*(\S+: )?COCOMO hours:/m);
    put(join(f.root, 'only.json'), JSON.stringify({ cocomo: { hours_per_person_month: 76 } }));
    const o = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'only.json' });
    assert.match(o.stdout, new RegExp(`^ +TOTAL .* ${(cocomoHours(120) / 2).toFixed(2).replace('.', '\\.')} +[\\d.-]+$`, 'm'));
    // a cocomo-only file keeps the built-in hours rates (the manual hours of the default scope)
    // BR3.1: the Kiro column is named for the tool and the total dollars column follows it; the hours columns are unchanged.
    assert.match(o.stdout, /^i-1 \(no complexity\) +alpha +1\.500 +0\.03 +6\.00 /m);
  } finally {
    f.cleanup();
  }
});

test('FR5.1/FR4.2/NFR5: export stores cocomo_hours per stage (null when none), prints no count line, no sizes', () => {
  const f = fixture();
  try {
    withWrites(f);
    const r = runExport({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'o.json', person: 'ana', now: NOW, toolVersion: '1.7.0' });
    assert.equal(r.exitCode, 0);
    assert.doesNotMatch(r.stdout, /^\s*(\S+: )?COCOMO hours:/m);
    const text = readFileSync(join(f.root, 'o.json'), 'utf8');
    const exp = parseExport(text).export;
    assert.equal(exp.format_version, 6);
    assert.equal(exp.stages[0].cocomo_hours, cocomoHours(120));
    assert.equal(exp.stages[1].cocomo_hours, null);
    assert.doesNotMatch(text, /a\.js|README|src\/|lines|\b120\b/);
  } finally {
    f.cleanup();
  }
});

test('FR1.1/FR1.2/FR2.1/FR2.3/FR3.1: report, export and combine print no cocomo h line, for one intent and several', () => {
  const f = fixture();
  try {
    withWrites(f);
    const none = /^\s*(\S+: )?COCOMO hours:/m;
    const fig = cocomoHours(120).toFixed(2).replace('.', '\\.');
    const one = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot });
    assert.doesNotMatch(one.stdout, none);
    assert.match(one.stdout, new RegExp(`^ +subtotal +1\\.500 .* ${fig} +[\\d.-]+$`, 'm'));
    assert.match(one.stdout, /^ +beta +0\.000 .* n\/a +[\d.-]+$/m);
    addSecondIntent(f);
    const many = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot });
    assert.match(many.stdout, /\nIntents: 2 /);
    assert.doesNotMatch(many.stdout, none);
    assert.match(many.stdout, new RegExp(`^ +subtotal +1\\.500 .* ${fig} +[\\d.-]+$`, 'm'));
    assert.match(many.stdout, new RegExp(`^ +TOTAL +3\\.750 .* ${fig} +[\\d.-]+$`, 'm'));
    const exp = runExport({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'o.json', person: 'ana', now: NOW, toolVersion: '1.7.2' });
    assert.equal(exp.exitCode, 0);
    assert.doesNotMatch(exp.stdout, none);
    put(join(f.root, 'a.json'), cocomoExport(5, 'ana', 3));
    put(join(f.root, 'b.json'), cocomoExport(5, 'bob', 4).replace('"intent":"i"', '"intent":"j"'));
    const comb = runCombine({ startDir: f.root, files: ['a.json', 'b.json'] });
    assert.doesNotMatch(comb.stdout, none);
    assert.match(comb.stdout, /^ +TEAM TOTAL +.* 7\.00 +[-\d.]+$/m);
  } finally {
    f.cleanup();
  }
});

function cocomoExport(version, person, cocomo) {
  return JSON.stringify({
    format_version: version,
    tool_version: '1',
    person,
    intent: 'i',
    scope: 'poc',
    complexity: '',
    exported_at: '2026-01-01T00:00:00Z',
    stages: [
      { stage: 'alpha', credits: 1, elapsed_hours: 1, multiplier: 1, ...(version >= 5 ? { cocomo_hours: cocomo } : {}) },
      { stage: 'beta', credits: 1, elapsed_hours: 1, multiplier: 1, ...(version >= 5 ? { cocomo_hours: null } : {}) },
    ],
    outside: 0,
  });
}

test('FR6.1/FR6.2: combine shows cocomo h from v5 exports, n/a for v4, never recomputed from --rates-file', () => {
  const f = fixture();
  try {
    put(join(f.root, 'v5.json'), cocomoExport(5, 'ana', 12.5));
    put(join(f.root, 'v4.json'), cocomoExport(4, 'bob'));
    put(join(f.root, 'r1.json'), JSON.stringify({ poc: { stages: { alpha: 10 } } }));
    put(join(f.root, 'r2.json'), JSON.stringify({ poc: { stages: { alpha: 20 } }, cocomo: { a: 9 } }));
    const only5 = runCombine({ startDir: f.root, files: ['v5.json'], ratesFile: 'r1.json' });
    assert.match(only5.stdout, /adjusted manual hours +COCOMO hours +adjusted saved hours/);
    assert.match(only5.stdout, /^i +ana +poc +no complexity +.* 12\.50 +[-\d.]+$/m);
    assert.doesNotMatch(only5.stdout, /^\s*(\S+: )?COCOMO hours:/m);
    assert.match(only5.stdout, /^ +TEAM TOTAL +.* 12\.50 +[-\d.]+$/m);
    const only4 = runCombine({ startDir: f.root, files: ['v4.json'], ratesFile: 'r1.json' });
    assert.match(only4.stdout, /^i +bob +poc +no complexity +.* n\/a +[-\d.]+$/m);
    assert.match(only4.stdout, /^ +TEAM TOTAL +.* n\/a +[-\d.]+$/m);
    assert.doesNotMatch(only4.stdout, /^\s*(\S+: )?COCOMO hours:/m);
    const mixed = runCombine({ startDir: f.root, files: ['v5.json', 'v4.json'], ratesFile: 'r1.json' });
    assert.match(mixed.stdout, /^ +TEAM TOTAL +.* 12\.50 +[-\d.]+$/m);
    assert.doesNotMatch(mixed.stdout, /^\s*(\S+: )?COCOMO hours:/m);
    const other = runCombine({ startDir: f.root, files: ['v5.json'], ratesFile: 'r2.json' });
    assert.match(other.stdout, /^ +TEAM TOTAL +.* 12\.50 +[-\d.]+$/m);
    assert.doesNotMatch(other.stdout, /^\s*(\S+: )?COCOMO hours:/m);
  } finally {
    f.cleanup();
  }
});

test('FR6.2: the newest export per person and intent still wins for cocomo h', () => {
  const f = fixture();
  try {
    const older = JSON.parse(cocomoExport(5, 'ana', 1));
    older.exported_at = '2025-12-31T00:00:00Z';
    put(join(f.root, 'old.json'), JSON.stringify(older));
    put(join(f.root, 'new.json'), cocomoExport(5, 'ana', 7));
    const r = runCombine({ startDir: f.root, files: ['old.json', 'new.json'] });
    assert.match(r.stdout, /^ +TEAM TOTAL +.* 7\.00 +[-\d.]+$/m);
    assert.doesNotMatch(r.stdout, /^\s*(\S+: )?COCOMO hours:/m);
  } finally {
    f.cleanup();
  }
});

test('NFR1/FR1.5: report and combine text are the 1.7.2 output followed by the explanation block', () => {
  const f = fixture();
  try {
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, intents: ['i-1'] });
    const BLOCK = '\n\nHow the hours are worked out:\n';
    assert.ok(r.stdout.includes(BLOCK));
    // BR3.1/BR3.3/BR5.2: a Kiro-only report keeps its figures and gains the total dollars column, the cost line and the rounding note.
    assert.equal(
      r.stdout.split(BLOCK)[0],
      [
        'Estimated hours saved: 11.83 hours (manual 12.00 hours minus actual 0.17 hours; an estimate). 1 intent had no complexity; its manual hours are the unscaled medium figures. Adjusted: 11.83 hours saved (manual 12.00 hours).',
        'Estimated cost: 0.08 dollars (an estimate; Kiro 3.750 credits at 0.02 each = 0.08).',
        'Intents: 1   Sessions: 1   Credit records: 3',
        'intent               stage              Kiro credits  total dollars (est.)  manual hours  actual hours  saved hours  adjusted manual hours  COCOMO hours  adjusted saved hours',
        '-------------------  -----------------  ------------  --------------------  ------------  ------------  -----------  ---------------------  ------------  --------------------',
        'i-1 (no complexity)  alpha                     1.500                  0.03          6.00          0.17         5.83                   6.00           n/a                  5.83',
        '                     beta                      0.000                  0.00          6.00          0.00         6.00                   6.00           n/a                  6.00',
        '                     subtotal                  1.500                  0.03         12.00          0.17        11.83                  12.00           n/a                 11.83',
        '-------------------  -----------------  ------------  --------------------  ------------  ------------  -----------  ---------------------  ------------  --------------------',
        '                     outside any stage         2.250                  0.05',
        '-------------------  -----------------  ------------  --------------------  ------------  ------------  -----------  ---------------------  ------------  --------------------',
        '                     TOTAL                     3.750                  0.08         12.00          0.17        11.83                  12.00           n/a                 11.83',
        'Dollar figures are estimates, rounded to the cent when shown; shown parts may not add exactly to a shown total.',
      ].join('\n'),
    );
    const exp = JSON.stringify({
      format_version: 5, tool_version: '1', person: 'ana', intent: 'i', scope: 'poc', complexity: '',
      exported_at: '2026-01-01T00:00:00Z',
      stages: [
        { stage: 'alpha', credits: 1, elapsed_hours: 1, multiplier: 1, cocomo_hours: 12.5 },
        { stage: 'beta', credits: 1, elapsed_hours: 1, multiplier: 0.5, cocomo_hours: null },
      ],
      outside: 0.5,
    });
    put(join(f.base, 'v5.json'), exp);
    const c = runCombine({ startDir: f.base, files: ['v5.json'] });
    assert.equal(
      c.stdout.split(BLOCK)[0],
      [
        'Intent: i',
        'stage            person     credits',
        '---------------  ------  ----------',
        'alpha            ana          1.000',
        'beta             ana          1.000',
        'outside a stage  ana          0.500',
        '---------------  ------  ----------',
        'TEAM TOTAL                    2.500',
        '',
        'Estimated hours saved: 1.00 hours (manual 3.00 hours minus actual 2.00 hours; an estimate). 1 intent had no complexity; its manual hours are the unscaled medium figures. Adjusted: 0.25 hours saved (manual 2.25 hours).',
        'intent  person      scope  complexity     manual hours  actual hours  saved hours  adjusted manual hours  COCOMO hours  adjusted saved hours',
        '------  ----------  -----  -------------  ------------  ------------  -----------  ---------------------  ------------  --------------------',
        'i       ana         poc    no complexity          3.00          2.00         1.00                   2.25         12.50                  0.25',
        '------  ----------  -----  -------------  ------------  ------------  -----------  ---------------------  ------------  --------------------',
        '        TEAM TOTAL                                3.00          2.00         1.00                   2.25         12.50                  0.25',
      ].join('\n'),
    );
    assert.ok(c.stdout.includes(BLOCK));
  } finally {
    f.cleanup();
  }
});
test('FR5.5/FR8: report, combine and dashboard output hold the hours table in effect and the steps to change it', () => {
  const f = fixture();
  try {
    put(join(f.root, 'rates.json'), JSON.stringify({ poc: { default: 2, stages: { feasibility: 5 } }, default: { default: 1 } }));
    const flat = (s) => s.replace(/\n {2,}/g, ' ');
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, ratesFile: 'rates.json' });
    assert.equal(r.exitCode, 0, r.stderr);
    assert.match(r.stdout, /^Scope default, from the file given with --rates-file\.$/m);
    assert.match(r.stdout, /^ {2}feasibility +1\.00\^ +1\.00\^ +1\.00\^$/m);
    assert.match(r.stdout, /^How to change the hours table:$/m);
    assert.match(r.stdout, /^1\. Create or edit aidlc\/stage-credits-rates\.json/m);
    // the path given with --rates-file is never printed (only the fixed project file name appears)
    assert.doesNotMatch(r.stdout.split('How the hours are worked out:')[1], /(?<!stage-credits-)rates\.json/);
    put(join(f.base, 'exp.json'), JSON.stringify({
      format_version: 5, tool_version: '1', person: 'ana', intent: 'i', scope: 'poc', complexity: 'large', exported_at: '2026-01-01T00:00:00Z',
      stages: [{ stage: 'alpha', credits: 1, elapsed_hours: 1, multiplier: 1, cocomo_hours: null }], outside: 0,
    }));
    const c = runCombine({ startDir: f.base, files: ['exp.json'], ratesFile: join(f.root, 'rates.json') });
    assert.equal(c.exitCode, 0, c.stderr);
    assert.match(c.stdout, /^Scope poc, from the file given with --rates-file\.$/m);
    assert.match(c.stdout, /^ {2}stage +small +medium +large \(used\)$/m);
    assert.match(c.stdout, /^ {2}feasibility +5\.00 +5\.00 +5\.00$/m);
    assert.match(flat(c.stdout), /computed from the rates in effect on the machine running combine/);
    assert.match(c.stdout, /^How to change the hours table:$/m);
    const d = runDashboard({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'd.html', ratesFile: 'rates.json', toolVersion: '1.14.0' });
    assert.equal(d.exitCode, 0, d.stderr);
    const page = readFileSync(join(f.root, 'd.html'), 'utf8');
    const data = JSON.parse(/<script id="dashboard-data" type="application\/json">(.*?)<\/script>/s.exec(page)[1]);
    assert.match(data.explanationHtml, /<caption>Scope default, from the file given with --rates-file\.<\/caption>/);
    assert.match(data.explanationHtml, /<h3>How to change the hours table<\/h3>/);
  } finally {
    f.cleanup();
  }
});

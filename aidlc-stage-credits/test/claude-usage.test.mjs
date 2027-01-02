// End to end: Claude Code usage beside Kiro credits through report, export, combine, calibrate and
// the command line. Sessions are hand-made with invented text.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, statSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runCalibrate, runCombine, runDashboard, runExport, runReport } from '../src/actions.mjs';
import { main } from '../src/cli.mjs';
import { parseExport, serializeExport } from '../src/exportfile.mjs';
import { loadRates } from '../src/rates.mjs';

const NOW = Date.parse('2026-01-01T11:00:00Z');
const AUDIT = [
  '**Timestamp**: 2026-01-01T10:00:00Z\n**Event**: STAGE_STARTED\n**Stage**: alpha\n',
  '**Timestamp**: 2026-01-01T10:10:00Z\n**Event**: STAGE_COMPLETED\n**Stage**: alpha\n',
  '**Timestamp**: 2026-01-01T10:20:00Z\n**Event**: STAGE_STARTED\n**Stage**: beta\n',
  '**Timestamp**: 2026-01-01T10:40:00Z\n**Event**: STAGE_COMPLETED\n**Stage**: beta\n',
].join('\n---\n');

function put(file, text) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
}
const kiroUsage = (ts, credits) => JSON.stringify({ timestamp: ts, payload: { type: 'usage_summary', promptTurnSummaries: [{ unit: 'credit', usage: credits }] } });
const U = (input, output, read = 0) => ({ input_tokens: input, output_tokens: output, cache_creation_input_tokens: 0, cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 0 }, cache_read_input_tokens: read });
const assistant = (root, ts, id, model, usageObj, content = [{ type: 'text', text: 'invented reply text' }]) =>
  JSON.stringify({ type: 'assistant', sessionId: 'sess-a', cwd: root, timestamp: ts, message: { id, model, content, usage: usageObj } });

/**
 * A project with one intent (alpha 10:00 to 10:10, beta 10:20 to 10:40). `kiro` and `claude` choose which
 * tool has data. Claude Code: alpha holds two sonnet records (1000 in, 100 out; 2000 in, 200 out), beta
 * holds one opus record (1000 in, 100 out), 10:50 is outside any stage.
 */
function fixture({ kiro = true, claude = true, extraClaude = [] } = {}) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'asc-claude-')));
  const root = join(base, 'project');
  const sessionsRoot = join(base, 'kiro-sessions');
  const claudeRoot = join(base, 'claude-projects');
  const intents = join(root, 'aidlc', 'spaces', 'default', 'intents');
  put(join(intents, 'active-intent'), 'i-1\n');
  put(join(intents, 'i-1', 'audit', 'a.md'), AUDIT);
  if (kiro) {
    put(join(sessionsRoot, 'ws', 's1', 'session.json'), JSON.stringify({ workspacePaths: [root] }));
    put(join(sessionsRoot, 'ws', 's1', 'messages.jsonl'), [kiroUsage('2026-01-01T10:05:00.000Z', 1.5), kiroUsage('2026-01-01T10:30:00.000Z', 2)].join('\n'));
  } else mkdirSync(sessionsRoot, { recursive: true });
  if (claude) {
    put(
      join(claudeRoot, root.replace(/[^A-Za-z0-9]/g, '-'), 'sess-a.jsonl'),
      [
        assistant(root, '2026-01-01T10:02:00Z', 'm1', 'claude-sonnet-4-5-20250929', U(1000, 100)),
        assistant(root, '2026-01-01T10:04:00Z', 'm2', 'claude-sonnet-4-5-20250929', U(2000, 200)),
        assistant(root, '2026-01-01T10:30:00Z', 'm3', 'claude-opus-4-5-20251101', U(1000, 100)),
        assistant(root, '2026-01-01T10:50:00Z', 'm4', 'claude-opus-4-5-20251101', U(100, 10)),
        ...extraClaude,
      ].join('\n') + '\n',
    );
  } else mkdirSync(claudeRoot, { recursive: true });
  return { base, root, sessionsRoot, claudeRoot, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}
const env = (f) => ({ startDir: f.root, sessionsRoot: f.sessionsRoot, claudeRoot: f.claudeRoot, now: NOW, noHistory: true });

function snapshot(dir) {
  const out = {};
  for (const rel of readdirSync(dir, { recursive: true })) {
    const p = join(dir, rel);
    if (statSync(p).isFile()) out[rel.split('\\').join('/')] = readFileSync(p, 'utf8');
  }
  return out;
}

// alpha: sonnet 3000 in x 3 + 300 out x 15 = 9000 + 4500 = 13500 micro-dollars = 0.0135
// beta: opus 1000 x 5 + 100 x 25 = 7500 micro-dollars = 0.0075; outside: opus 100 x 5 + 10 x 25 = 750
const ALPHA_TOKENS = 3300;
const BETA_TOKENS = 1100;

test('FR3.1/FR3.2/FR3.3: a mixed report has a column per tool, subtotals, TOTAL, the total dollars and the cost line', () => {
  const f = fixture();
  try {
    const r = runReport(env(f));
    assert.equal(r.exitCode, 0, r.stderr);
    assert.equal(r.stderr, '');
    assert.match(r.stdout, /Kiro credits +Claude Code tokens +Claude Code dollars \(est\.\) +total dollars \(est\.\)/);
    assert.match(r.stdout, /^i-1 \(no complexity\) +alpha +1\.500 +3,300 +0\.01 +0\.04 /m);
    assert.match(r.stdout, /^ +beta +2\.000 +1,100 +0\.01 +0\.05 /m);
    assert.match(r.stdout, /^ +subtotal +3\.500 +4,400 +0\.02 +0\.09 /m);
    assert.match(r.stdout, /^ +outside any stage +0\.000 +110 +0\.00 +0\.00$/m);
    assert.match(r.stdout, /^ +TOTAL +3\.500 +4,510 +0\.02 +0\.09 /m);
    // 3.5 credits x 0.02 = 0.07; Claude Code 0.0135 + 0.0075 + 0.00075 = 0.02175; total 0.09175 rounds to 0.09
    assert.match(r.stdout, /^Estimated cost: 0\.09 dollars \(an estimate; Kiro 3\.500 credits at 0\.02 each = 0\.07 plus Claude Code 0\.02\)\.$/m);
    assert.match(r.stdout, /Intents: 1 {3}Sessions: 1 {3}Credit records: 2 {3}Claude Code records: 4/);
    // the counts line says how much of the token total was read from the prompt cache
    assert.match(r.stdout, /Claude Code records: 4 {3}Claude Code tokens: 4,510 without cache reads/);
    assert.match(r.stdout, /Dollar figures are estimates/);
    assert.match(r.stdout, /About the Claude Code figures:/);
    assert.match(r.stdout, /as\s+of\s+2026-12-30/);
    assert.match(r.stdout, /"prices"\s+entry/);
  } finally {
    f.cleanup();
  }
});

test('FR3.4: a Claude Code only report works and never mentions Kiro; a Kiro only report never mentions Claude', () => {
  const f = fixture({ kiro: false });
  try {
    const r = runReport(env(f));
    assert.equal(r.exitCode, 0, r.stderr);
    assert.doesNotMatch(r.stdout + r.stderr, /Kiro/);
    assert.match(r.stdout, /Claude Code tokens/);
    assert.match(r.stdout, /^ +TOTAL +4,510 +0\.02 +0\.02 /m);
    assert.match(r.stdout, /^Estimated cost: 0\.02 dollars \(an estimate; Claude Code 0\.02\)\.$/m);
  } finally {
    f.cleanup();
  }
  const g = fixture({ claude: false });
  try {
    const r = runReport(env(g));
    assert.equal(r.exitCode, 0, r.stderr);
    assert.doesNotMatch(r.stdout + r.stderr, /Claude/);
    assert.doesNotMatch(r.stdout, /About the Claude Code figures/);
  } finally {
    g.cleanup();
  }
});

test('FR3.8: neither tool present stops with one message naming both folders, exit 1, no file', () => {
  const f = fixture({ kiro: false, claude: false });
  try {
    const before = snapshot(f.base);
    for (const run of [
      () => runReport(env(f)),
      () => runDashboard({ ...env(f), file: 'd.html', toolVersion: '1' }),
      () => runExport({ ...env(f), file: 'o.json', person: 'a', toolVersion: '1' }),
      () => runCalibrate(env(f)),
    ]) {
      const r = run();
      assert.equal(r.exitCode, 1);
      assert.equal(r.stdout, '');
      assert.ok(r.stderr.includes(f.sessionsRoot) && r.stderr.includes(f.claudeRoot), r.stderr);
    }
    assert.deepEqual(snapshot(f.base), before);
  } finally {
    f.cleanup();
  }
});

test('FR3.6/BR3.6: the hours figures are the same with and without Claude Code data', () => {
  const f = fixture();
  try {
    const hoursOf = (stdout) =>
      stdout
        .split('\n')
        .filter((l) => /^(i-1|\s+(beta|alpha|subtotal|TOTAL))/.test(l))
        .map((l) => l.trim().split(/\s+/).slice(-6).join(' '));
    const both = runReport(env(f));
    const without = runReport({ ...env(f), claudeRoot: join(f.base, 'none') });
    assert.equal(both.exitCode, 0);
    assert.equal(without.exitCode, 0);
    assert.deepEqual(hoursOf(both.stdout), hoursOf(without.stdout));
    assert.equal(both.stdout.split('\n')[0], without.stdout.split('\n')[0]);
  } finally {
    f.cleanup();
  }
});

test('FR2.3/FR3.9: an unpriced model and a record with a missing count make the figures partial, with counts', () => {
  const f = fixture();
  try {
    put(
      join(f.claudeRoot, f.root.replace(/[^A-Za-z0-9]/g, '-'), 'extra.jsonl'),
      [
        assistant(f.root, '2026-01-01T10:06:00Z', 'u1', 'claude-brand-new-9', U(500, 50)),
        assistant(f.root, '2026-01-01T10:07:00Z', 'i1', 'claude-sonnet-4-5-x', { input_tokens: 10, output_tokens: 10, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 }),
        assistant(f.root, '2026-01-01T10:08:00Z', 'i2', 'claude-sonnet-4-5-x', { input_tokens: 10, output_tokens: 10 }),
      ].join('\n') + '\n',
    );
    const r = runReport(env(f));
    assert.equal(r.exitCode, 0, r.stderr);
    // i1 has cache creation as one total of 0, so it is complete; i2 lacks every cache count: incomplete
    assert.match(r.stdout, /^i-1 \(no complexity\) +alpha .* partial \(1 record without a price, 1 incomplete\) +0\.04 partial /m);
    assert.match(r.stdout, /^ +TOTAL .* partial \(1 record without a price, 1 incomplete\)/m);
    assert.match(r.stdout, /^Estimated cost: .*partial/m);
    // the tokens of the unpriced record are in the figures
    assert.match(r.stdout, /^i-1 \(no complexity\) +alpha +1\.500 +3,890 /m);
  } finally {
    f.cleanup();
  }
});

test('FR2.5: a prices entry of the rates file replaces one prefix, keeps the others and the built-in hours; a bad entry is refused', () => {
  const f = fixture();
  try {
    put(join(f.root, 'rates.json'), JSON.stringify({ prices: { 'claude-opus-4-5': { input: 10, output: 50, cache_write_5m: 12.5, cache_write_1h: 20, cache_read: 1 } } }));
    const loaded = loadRates({ projectDir: f.root, ratesFile: 'rates.json' });
    assert.equal(loaded.builtInHours, true);
    assert.equal(loaded.prices['claude-opus-4-5'].input, 10);
    assert.equal(loaded.prices['claude-sonnet-4-5'].input, 3);
    const r = runReport({ ...env(f), ratesFile: 'rates.json' });
    assert.equal(r.exitCode, 0, r.stderr);
    // beta: opus now 1000 x 10 + 100 x 50 = 15000 micro-dollars = 0.015 -> 0.02
    assert.match(r.stdout, /^ +beta +2\.000 +1,100 +0\.02 /m);
    assert.match(r.stdout, /with\s+entries\s+replaced\s+by\s+the\s+rates\s+file/);
    put(join(f.root, 'bad.json'), JSON.stringify({ prices: { 'claude-opus-4-5': { input: -1, output: 1, cache_write_5m: 1, cache_write_1h: 1, cache_read: 1 } } }));
    const bad = runReport({ ...env(f), ratesFile: 'bad.json' });
    assert.equal(bad.exitCode, 1);
    assert.equal(bad.stdout, '');
    assert.match(bad.stderr, /^Rates file bad\.json: prices "claude-opus-4-5" field input must be a number of zero or more with at most 6 decimals\./);
  } finally {
    f.cleanup();
  }
});

test('FR4.1/FR4.2/FR4.4: export version 6 carries tokens, exact pico-dollars, counts and models, and nothing that identifies a file or a prompt', () => {
  const f = fixture();
  try {
    const before = snapshot(f.base);
    const r = runExport({ ...env(f), file: 'o.json', person: 'ana', toolVersion: '1.16.0' });
    assert.equal(r.exitCode, 0, r.stderr);
    assert.match(r.stdout, /^Estimated hours saved: /);
    assert.match(r.stdout, /^Estimated cost: 0\.09 dollars /m);
    const added = Object.keys(snapshot(f.base)).filter((k) => !(k in before));
    assert.deepEqual(added, ['project/o.json']);
    const text = readFileSync(join(f.root, 'o.json'), 'utf8');
    const exp = parseExport(text).export;
    assert.equal(exp.format_version, 6);
    assert.equal(exp.credit_cost, 0.02);
    assert.equal(exp.prices_as_of, '2026-12-30');
    const alpha = exp.stages.find((s) => s.stage === 'alpha');
    assert.deepEqual(alpha.claude, {
      tokens: ALPHA_TOKENS,
      cache_read_tokens: 0,
      pico_dollars: '13500000000',
      unpriced_records: 0,
      incomplete_records: 0,
      models: [{ model: 'claude-sonnet-4-5-20250929', records: 2, tokens: ALPHA_TOKENS, cache_read_tokens: 0, pico_dollars: '13500000000', unpriced_records: 0 }],
    });
    assert.equal(exp.stages.find((s) => s.stage === 'beta').claude.tokens, BETA_TOKENS);
    assert.equal(exp.outside_claude.pico_dollars, '750000000');
    // nothing that identifies a person's files, sessions or prompts
    assert.doesNotMatch(text, /sess-a|invented reply|\/project|asc-claude|cwd|"m1"/);
    // CSV form: same totals, no per-model figures
    const c = runExport({ ...env(f), file: 'o.csv', person: 'ana', toolVersion: '1.16.0' });
    assert.equal(c.exitCode, 0, c.stderr);
    const csv = readFileSync(join(f.root, 'o.csv'), 'utf8');
    assert.doesNotMatch(csv, /claude-sonnet|sess-a|\/project/);
    const back = parseExport(csv).export;
    assert.equal(back.stages.find((s) => s.stage === 'alpha').claude.pico_dollars, '13500000000');
    assert.equal(back.stages.find((s) => s.stage === 'alpha').claude.models, undefined);
    assert.equal(serializeExport(back, 'csv'), csv);
  } finally {
    f.cleanup();
  }
});

/** A version 6 export file text written by `export`, for combine tests. */
function exportOf(f, person, file) {
  const r = runExport({ ...env(f), file, person, toolVersion: '1.16.0' });
  assert.equal(r.exitCode, 0, r.stderr);
  return join(f.root, file);
}

test('FR4.3: combine adds the exported figures per person, totals the team and carries the same figures in --html', () => {
  const f = fixture();
  const g = fixture();
  try {
    const a = exportOf(f, 'ana', 'ana.json');
    const b = exportOf(g, 'ben', 'ben.json');
    const r = runCombine({ startDir: f.root, files: [a, b], html: 'c.html' });
    assert.equal(r.exitCode, 0, r.stderr);
    assert.match(r.stdout, /stage +person +Kiro credits +Claude Code tokens +Claude Code dollars \(est\.\) +total dollars \(est\.\)/);
    assert.match(r.stdout, /^alpha +ana +1\.500 +3,300 +0\.01 +0\.04$/m);
    assert.match(r.stdout, /^TEAM TOTAL +7\.000 +9,020 +0\.04 +0\.18$/m);
    assert.match(r.stdout, /^Estimated cost: 0\.18 dollars /m);
    assert.match(r.stdout, /About the Claude Code figures:/);
    const page = readFileSync(join(f.root, 'c.html'), 'utf8');
    assert.match(page, /Usage and estimated cost per intent/);
    assert.match(page, /Claude Code tokens per intent \(team total\)/);
    assert.ok(page.includes('9,020'));
  } finally {
    f.cleanup();
    g.cleanup();
  }
});

test('R-06/BR4.3: an export before version 6 shows n/a for Claude Code and uses this machine\'s credit cost; different price dates are noted once', () => {
  const f = fixture();
  try {
    const a = exportOf(f, 'ana', 'ana.json');
    const old = JSON.stringify({
      format_version: 5, tool_version: '1.15.1', person: 'ben', intent: 'i-1', scope: 'default', complexity: '',
      exported_at: '2026-01-01T00:00:00Z',
      stages: [{ stage: 'alpha', credits: 10, elapsed_hours: 1, multiplier: 1, cocomo_hours: null }],
      outside: 0,
    });
    put(join(f.root, 'old.json'), old);
    const newer = JSON.parse(readFileSync(a, 'utf8'));
    newer.person = 'cy';
    newer.prices_as_of = '2026-06-01';
    put(join(f.root, 'cy.json'), JSON.stringify(newer));
    const r = runCombine({ startDir: f.root, files: [a, join(f.root, 'old.json'), join(f.root, 'cy.json')] });
    assert.equal(r.exitCode, 0, r.stderr);
    assert.match(r.stdout, /^alpha +ben +10\.000 +n\/a +n\/a +0\.20$/m);
    assert.equal(r.stdout.split('Note: the exports carry different price table dates').length - 1, 1);
    assert.match(r.stdout, /2026-06-01, 2026-12-30/);
    assert.match(r.stdout, /before version 6 have no Claude Code figures/);
  } finally {
    f.cleanup();
  }
});

test('BR4.3/BR3.9: any export with unpriced records makes the team figures partial', () => {
  const f = fixture({ extraClaude: [assistant('PLACEHOLDER', '2026-01-01T10:06:00Z', 'u1', 'claude-brand-new-9', U(5, 5))] });
  try {
    // the extra record carries a placeholder folder, so it is outside the project: rewrite it with the real one
    const dir = join(f.claudeRoot, f.root.replace(/[^A-Za-z0-9]/g, '-'));
    put(join(dir, 'sess-a.jsonl'), readFileSync(join(dir, 'sess-a.jsonl'), 'utf8').replace(/PLACEHOLDER/g, f.root.replace(/\\/g, '\\\\')));
    const a = exportOf(f, 'ana', 'ana.json');
    const r = runCombine({ startDir: f.root, files: [a] });
    assert.equal(r.exitCode, 0, r.stderr);
    assert.match(r.stdout, /partial \(1 record without a price\)/);
    assert.match(r.stdout, /^Estimated cost: .*partial/m);
  } finally {
    f.cleanup();
  }
});

test('FR4.4: a version 7 file is refused by name; a bad version 6 CSV is refused with its reason; the others are still read', () => {
  const f = fixture();
  try {
    const a = exportOf(f, 'ana', 'ana.json');
    const v7 = JSON.parse(readFileSync(a, 'utf8'));
    v7.format_version = 7;
    put(join(f.root, 'v7.json'), JSON.stringify(v7));
    put(join(f.root, 'bad.csv'), 'format_version,tool_version\n6,1\n');
    const r = runCombine({ startDir: f.root, files: [a, join(f.root, 'v7.json'), join(f.root, 'bad.csv')] });
    assert.equal(r.exitCode, 2);
    assert.match(r.stderr, /v7\.json skipped: format_version 7 is newer than this tool reads \(6\)/);
    assert.match(r.stderr, /bad\.csv skipped: the CSV header row is not the expected one \(expected format_version,tool_version,/);
    assert.match(r.stdout, /^alpha +ana /m);
  } finally {
    f.cleanup();
  }
});

test('BR4.2: a version 6 CSV row of the wrong width or with a text token count is refused', () => {
  const f = fixture();
  try {
    const a = exportOf(f, 'ana', 'ana.csv');
    const lines = readFileSync(a, 'utf8').split('\n');
    const cut = [lines[0], lines[1].split(',').slice(0, -1).join(','), ...lines.slice(2)].join('\n');
    assert.match(parseExport(cut).reason, /a CSV row does not have 20 columns/);
    const cols = lines[1].split(',');
    cols[15] = 'many';
    assert.match(parseExport([lines[0], cols.join(','), ...lines.slice(2)].join('\n')).reason, /claude_tokens "many" is not a whole number/);
  } finally {
    f.cleanup();
  }
});

test('FR6.1/FR6.2: COCOMO lines count the Write, Edit and MultiEdit calls of Claude Code; a session without them shows n/a', () => {
  const f = fixture();
  try {
    const none = runReport(env(f));
    assert.match(none.stdout, /^i-1 \(no complexity\) +alpha .* n\/a +\S+$/m);
    const write = (id, ts, name, input) =>
      assistant(f.root, ts, `w-${id}`, 'claude-sonnet-4-5-x', U(1, 1), [{ type: 'tool_use', id, name, input }]);
    const dir = join(f.claudeRoot, f.root.replace(/[^A-Za-z0-9]/g, '-'));
    put(
      join(dir, 'writes.jsonl'),
      [
        write('t1', '2026-01-01T10:03:00Z', 'Write', { file_path: join(f.root, 'src', 'a.js'), content: Array.from({ length: 100 }, (_, i) => `line ${i}`).join('\n') + '\n' }),
        write('t2', '2026-01-01T10:05:00Z', 'Edit', { file_path: join(f.root, 'src', 'a.js'), old_string: 'line 1', new_string: 'x\ny' }),
        write('t3', '2026-01-01T10:06:00Z', 'Write', { file_path: join(f.root, 'aidlc', 'record.md'), content: 'x\n'.repeat(50) }),
      ].join('\n') + '\n',
    );
    const r = runReport(env(f));
    assert.equal(r.exitCode, 0, r.stderr);
    // 102 lines in alpha (the aidlc folder is never counted); beta has none
    assert.doesNotMatch(r.stdout.split('\n').find((l) => /\balpha\b/.test(l)) ?? '', /n\/a +\S+$/);
    const net = (() => {
      put(join(f.root, 'net.json'), JSON.stringify({ cocomo: { lines: 'net' } }));
      return runReport({ ...env(f), ratesFile: 'net.json' });
    })();
    assert.equal(net.exitCode, 0, net.stderr);
    assert.notEqual(net.stdout, r.stdout);
  } finally {
    f.cleanup();
  }
});

test('FR3.7/BR3.7: calibrate reads the shared collection: Claude Code writes give COCOMO lines and the no-data stop names both folders', () => {
  const f = fixture({ kiro: false });
  try {
    const dir = join(f.claudeRoot, f.root.replace(/[^A-Za-z0-9]/g, '-'));
    put(
      join(dir, 'writes.jsonl'),
      assistant(f.root, '2026-01-01T10:03:00Z', 'w1', 'claude-sonnet-4-5-x', U(1, 1), [{ type: 'tool_use', id: 't1', name: 'Write', input: { file_path: join(f.root, 'src', 'a.js'), content: 'x\n'.repeat(200) } }]) + '\n',
    );
    put(join(f.root, 'rates.json'), JSON.stringify({ default: { default: 5 } }));
    const r = runCalibrate({ startDir: f.root, sessionsRoot: f.sessionsRoot, claudeRoot: f.claudeRoot, ratesFile: 'rates.json', noHistory: true });
    assert.equal(r.exitCode, 0, r.stderr);
    assert.match(r.stdout, /^default +1 +200 +/m);
    const none = runCalibrate({ startDir: f.root, sessionsRoot: f.sessionsRoot, claudeRoot: join(f.base, 'none'), ratesFile: 'rates.json', noHistory: true });
    assert.equal(none.exitCode, 1);
    assert.ok(none.stderr.includes(f.sessionsRoot) && none.stderr.includes(join(f.base, 'none')));
  } finally {
    f.cleanup();
  }
});

test('BR1.1: the command line reads Claude Code only from the folder it is given; none given means none read', () => {
  const f = fixture({ kiro: false });
  try {
    const given = main(['--no-history'], { cwd: f.root, sessionsRoot: f.sessionsRoot, claudeRoot: f.claudeRoot, now: NOW });
    assert.equal(given.exitCode, 0, given.stderr);
    assert.match(given.stdout, /Claude Code tokens/);
    const missing = main(['--no-history'], { cwd: f.root, sessionsRoot: f.sessionsRoot, now: NOW });
    assert.equal(missing.exitCode, 1);
    assert.match(missing.stderr, /^No usage found for /);
  } finally {
    f.cleanup();
  }
});

test('FR5.2: report --html names each tool in the table and the charts and says the dollars are estimates', () => {
  const f = fixture();
  try {
    const r = runReport({ ...env(f), html: 'r.html' });
    assert.equal(r.exitCode, 0, r.stderr);
    const page = readFileSync(join(f.root, 'r.html'), 'utf8');
    for (const t of ['Kiro credits', 'Claude Code tokens', 'Claude Code dollars (est.)', 'total dollars (est.)', 'Estimated cost', 'Kiro credits per intent', 'Claude Code tokens per intent', 'Estimated dollars per intent (est.)', 'Claude Code tokens per stage: i-1']) {
      assert.ok(page.includes(t), t);
    }
    assert.match(page, /Dollar figures are estimates/);
    assert.match(page, /About the Claude Code figures/);
    assert.doesNotMatch(page, /<link|<img|https?:|\ssrc=|url\(|@import|\son[a-z]+=/i);
  } finally {
    f.cleanup();
  }
});

test('FR5.3: the explanation block prints the price table in effect, each row marked built-in or rates file', () => {
  const f = fixture();
  try {
    const ratesFile = join(f.root, 'rates.json');
    put(ratesFile, JSON.stringify({ prices: { 'claude-opus-4-5': { input: 7, output: 35, cache_write_5m: 8.75, cache_write_1h: 14, cache_read: 0.7 }, 'claude-new-1': { input: 1, output: 2, cache_write_5m: 3, cache_write_1h: 4, cache_read: 0.5 } } }));
    const r = runReport({ ...env(f), ratesFile });
    assert.equal(r.exitCode, 0, r.stderr);
    assert.match(r.stdout, /Claude price table in effect \(US dollars per million tokens/);
    assert.match(r.stdout, /^ +model prefix +input +output +cache write 5m +cache write 1h +cache read +from$/m);
    assert.match(r.stdout, /^ +claude-sonnet-4-5 +3 +15 +3\.75 +6 +0\.3 +built-in$/m);
    assert.match(r.stdout, /^ +claude-opus-4-5 +7 +35 +8\.75 +14 +0\.7 +rates file$/m);
    assert.match(r.stdout, /^ +claude-new-1 +1 +2 +3 +4 +0\.5 +rates file$/m);
    // the page carries the same table, with a caption and header cells
    const page = join(f.root, 'report.html');
    const h = runReport({ ...env(f), ratesFile, html: page });
    assert.equal(h.exitCode, 0, h.stderr);
    const html = readFileSync(page, 'utf8');
    assert.match(html, /<caption>Claude price table in effect/);
    assert.match(html, /claude-opus-4-5<\/th>/);
  } finally {
    f.cleanup();
  }
});

// ---- the project's Claude Code history file: the figures survive when Claude Code removes its files ----

const HISTORY = (f) => join(f.root, 'aidlc', 'stage-credits-claude-history.json');
const historyEnv = (f) => ({ startDir: f.root, sessionsRoot: f.sessionsRoot, claudeRoot: f.claudeRoot, now: NOW });

test('history: the first run saves the Claude Code usage, a later run uses it when the session files are gone', () => {
  const f = fixture();
  try {
    const first = runReport(historyEnv(f));
    assert.equal(first.exitCode, 0, first.stderr);
    assert.match(first.stderr, /Note: saved the Claude Code usage of this project in .*stage-credits-claude-history\.json \(4 records\)/);
    const saved = readFileSync(HISTORY(f), 'utf8');
    // counts, times and model names only: no session id, no message id, no text, no folder
    assert.doesNotMatch(saved, /sess-a|"m1"|invented reply|\/project|asc-claude|cwd/);
    const again = runReport(historyEnv(f));
    assert.equal(again.stderr, '', 'nothing new to save, nothing to say');
    assert.equal(readFileSync(HISTORY(f), 'utf8'), saved, 'an unchanged history is not rewritten');
    assert.equal(again.stdout, first.stdout);

    // Claude Code removes its session files
    rmSync(f.claudeRoot, { recursive: true, force: true });
    const after = runReport(historyEnv(f));
    assert.equal(after.exitCode, 0, after.stderr);
    assert.match(after.stderr, /Note: 4 Claude Code records are no longer in Claude Code's own session files; they come from /);
    assert.equal(after.stdout, first.stdout, 'the same figures as before the files were removed');
    assert.equal(readFileSync(HISTORY(f), 'utf8'), saved);
  } finally {
    f.cleanup();
  }
});

test('history: new session records are added, a repeated message counts once with its highest output', () => {
  const f = fixture();
  try {
    runReport(historyEnv(f));
    const dir = join(f.claudeRoot, f.root.replace(/[^A-Za-z0-9]/g, '-'));
    // m1 written again with a higher output count, and one new message
    put(
      join(dir, 'sess-b.jsonl'),
      [
        assistant(f.root, '2026-01-01T10:02:00Z', 'm1', 'claude-sonnet-4-5-20250929', U(1000, 500)).replace('sess-a', 'sess-a'),
        assistant(f.root, '2026-01-01T10:32:00Z', 'm9', 'claude-opus-4-5-20251101', U(10, 10)),
      ].join('\n') + '\n',
    );
    const r = runReport(historyEnv(f));
    assert.equal(r.exitCode, 0, r.stderr);
    assert.match(r.stdout, /Claude Code records: 5/);
    const rows = JSON.parse(readFileSync(HISTORY(f), 'utf8')).records;
    assert.equal(rows.length, 5);
    assert.equal(rows.find((x) => x[3] === 1000 && x[4] === 500) !== undefined, true, 'the m1 row holds the higher output count');
    assert.equal(rows.some((x) => x[3] === 1000 && x[4] === 100 && x[1] === Date.parse('2026-01-01T10:02:00Z')), false, 'and only that one');
  } finally {
    f.cleanup();
  }
});

test('history: --no-history neither reads nor writes the file', () => {
  const f = fixture();
  try {
    runReport(historyEnv(f));
    const saved = readFileSync(HISTORY(f), 'utf8');
    rmSync(f.claudeRoot, { recursive: true, force: true });
    const r = main(['--no-history'], { cwd: f.root, sessionsRoot: f.sessionsRoot, claudeRoot: f.claudeRoot, now: NOW });
    assert.equal(r.exitCode, 0, r.stderr);
    assert.doesNotMatch(r.stdout, /Claude Code tokens/, 'the recovered records are left out');
    assert.equal(readFileSync(HISTORY(f), 'utf8'), saved, 'and the file is as it was');
    const withIt = main([], { cwd: f.root, sessionsRoot: f.sessionsRoot, claudeRoot: f.claudeRoot, now: NOW });
    assert.match(withIt.stdout, /Claude Code tokens/);
  } finally {
    f.cleanup();
  }
});

test('history: a history file that cannot be used is left as it is, with a warning, and the run goes on', () => {
  const f = fixture();
  try {
    put(HISTORY(f), '{ not json');
    const r = runReport(historyEnv(f));
    assert.equal(r.exitCode, 0, r.stderr);
    assert.match(r.stderr, /Claude Code history file .* is not used: it is not valid JSON\. Fix or remove it; it was not changed\./);
    assert.equal(readFileSync(HISTORY(f), 'utf8'), '{ not json');
    assert.match(r.stdout, /Claude Code tokens/, 'the session files still count');
  } finally {
    f.cleanup();
  }
});

test('history: a project with no Claude Code session files and no history still stops with the no-data message', () => {
  const f = fixture({ kiro: false, claude: false });
  try {
    const r = runReport(historyEnv(f));
    assert.equal(r.exitCode, 1);
    assert.match(r.stderr, /^No usage found for /);
    assert.equal(readdirSync(join(f.root, 'aidlc')).includes('stage-credits-claude-history.json'), false, 'no empty history file is made');
  } finally {
    f.cleanup();
  }
});

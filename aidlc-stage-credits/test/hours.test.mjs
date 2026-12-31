import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BUILT_IN_RATES, STAGES, loadRates, parseRates, resolveHours } from '../src/rates.mjs';
import { levelFor } from '../src/complexity.mjs';
import { applyAdjustments } from '../src/adjust.mjs';
import { readIntentScopes } from '../src/project.mjs';
import { attributeIntents, computeHours, formatIntentsReport, hoursHeadline } from '../src/intents.mjs';
import { buildExport, parseExport, serializeExport, exportProblem } from '../src/exportfile.mjs';
import { runCombine, runExport, runReport } from '../src/actions.mjs';
import { main } from '../src/cli.mjs';

function put(file, text) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
}
function tmp() {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'asc-hours-')));
  return { base, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}
const ev = (ts, event, stage) => `**Timestamp**: ${ts}\n**Event**: ${event}\n**Stage**: ${stage}\n`;
const audit = (...evs) => evs.join('\n---\n');

// ---- rates ----
test('FR1.3/FR1.4/A4: every built-in scope has all 33 stages; bootstrap stages are 0', () => {
  assert.equal(STAGES.length, 33);
  for (const scope of ['poc', 'refactor', 'express', 'default']) {
    for (const stage of STAGES) assert.equal(typeof BUILT_IN_RATES[scope].stages[stage], 'number', `${scope}/${stage}`);
    for (const b of ['workspace-scaffold', 'workspace-detection', 'state-init']) {
      assert.equal(BUILT_IN_RATES[scope].stages[b], 0);
    }
  }
  assert.equal(BUILT_IN_RATES.express.stages['code-generation'], 89.6);
  assert.equal(BUILT_IN_RATES.poc.default, 1.5);
});

// The other 31 stages: express, poc, refactor, default hours as before the rate-table update.
const UNCHANGED = {
  'workspace-scaffold': [0, 0, 0, 0], 'workspace-detection': [0, 0, 0, 0], 'state-init': [0, 0, 0, 0],
  'intent-capture': [1, 1, 1, 2], 'market-research': [2, 1, 2, 4], feasibility: [2, 1, 2, 4],
  'scope-definition': [1, 1, 2, 3], 'team-formation': [0.5, 0.5, 1, 1], 'rough-mockups': [2, 1, 2, 4],
  'approval-handoff': [0.5, 0.5, 0.5, 1], 'reverse-engineering': [4, 2, 6, 6], 'practices-discovery': [2, 1, 2, 3],
  'requirements-analysis': [4, 2, 4, 8], 'user-stories': [3, 1.5, 3, 6], 'refined-mockups': [4, 2, 4, 8],
  'domain-design': [4, 2, 4, 8], 'units-generation': [2, 1, 2, 4], 'contract-design': [3, 1.5, 3, 6],
  'delivery-planning': [2, 1, 2, 4], 'functional-design': [4, 2, 4, 8], 'nfr-requirements': [2, 1, 2, 4],
  'nfr-design': [2, 1, 2, 4], 'infrastructure-design': [3, 1.5, 3, 6], 'build-and-test': [6, 3, 6, 10],
  'ci-pipeline': [4, 2, 4, 6], 'deployment-pipeline': [4, 2, 4, 6], 'environment-provisioning': [4, 2, 4, 8],
  'observability-setup': [4, 2, 4, 8], 'incident-response': [3, 1.5, 3, 6], 'performance-validation': [4, 2, 4, 8],
  'feedback-optimization': [2, 1, 2, 4],
};

test('FR1.1-FR1.3/FR2.1/FR2.2/FR3.1/NFR1: new code-generation and deployment-execution hours; nothing else changed', () => {
  const scopes = ['express', 'poc', 'refactor', 'default'];
  const NEW = { 'code-generation': [89.6, 44.8, 89.6, 134.4], 'deployment-execution': [11.2, 5.6, 11.2, 22.4] };
  scopes.forEach((scope, i) => {
    for (const [stage, vals] of Object.entries(NEW)) {
      assert.equal(BUILT_IN_RATES[scope].stages[stage], vals[i], `${scope}/${stage}`);
    }
    assert.equal(Object.keys(UNCHANGED).length, 31);
    for (const [stage, vals] of Object.entries(UNCHANGED)) {
      assert.equal(BUILT_IN_RATES[scope].stages[stage], vals[i], `${scope}/${stage} unchanged`);
    }
    assert.equal(Object.keys(BUILT_IN_RATES[scope].stages).length, 33);
  });
  assert.deepEqual(scopes.map((s) => BUILT_IN_RATES[s].default), [3, 1.5, 3, 6]);
  assert.deepEqual(resolveHours(BUILT_IN_RATES, 'express', 'code-generation', 'small'), { hours: 44.8, noRate: false });
  assert.deepEqual(resolveHours(BUILT_IN_RATES, 'express', 'code-generation', 'large'), { hours: 179.2, noRate: false });
});

test('FR3.1: a complexity level follows point counts, not hours', () => {
  assert.equal(levelFor(20), 'small');
  assert.equal(levelFor(21), 'medium');
  assert.equal(levelFor(45), 'medium');
  assert.equal(levelFor(46), 'large');
});

test('FR1.1/FR1.2/FR2.2: project file replaces built-ins; --rates-file replaces both', () => {
  const t = tmp();
  try {
    const proj = join(t.base, 'proj');
    put(join(proj, 'aidlc', 'stage-credits-rates.json'), JSON.stringify({ default: { default: 2, stages: { a: 5 } } }));
    put(join(t.base, 'other.json'), JSON.stringify({ x: { default: 9 } }));
    assert.equal(loadRates({ projectDir: join(t.base, 'none') }).source, 'built-in');
    const p = loadRates({ projectDir: proj });
    assert.deepEqual(p.rates, { default: { default: 2, stages: { a: 5 } } });
    const o = loadRates({ projectDir: proj, ratesFile: join(t.base, 'other.json') });
    assert.deepEqual(o.rates, { x: { default: 9 } });
  } finally {
    t.cleanup();
  }
});

test('FR1.5/FR2.2: missing file, bad JSON, negative value and wrong shape are refused with names', () => {
  const t = tmp();
  try {
    assert.match(loadRates({ projectDir: t.base, ratesFile: 'nope.json' }).error, /nope\.json cannot be read/);
    assert.match(parseRates('{oops', 'r.json').error, /r\.json is not valid JSON/);
    assert.match(parseRates('{"poc":{"stages":{"intent-capture":-1}}}', 'r.json').error, /r\.json.*scope "poc", stage "intent-capture"/);
    assert.match(parseRates('{"poc":{"default":"x"}}', 'r.json').error, /scope "poc" default/);
    assert.match(parseRates('[]', 'r.json').error, /must hold an object/);
    assert.match(parseRates('{"poc":{"stages":[]}}', 'r.json').error, /stages must be an object/);
    put(join(t.base, 'aidlc', 'stage-credits-rates.json'), '{"poc":5}');
    assert.match(loadRates({ projectDir: t.base }).error, /stage-credits-rates\.json: scope "poc" must be an object/);
  } finally {
    t.cleanup();
  }
});

test('FR2.3: fallback chain stage, scope default, default-scope stage, default-scope default, no rate', () => {
  const rates = { s: { default: 3, stages: { a: 1 } }, default: { default: 7, stages: { b: 5, a: 99 } }, only: { stages: { z: 1 } } };
  assert.deepEqual(resolveHours(rates, 's', 'a'), { hours: 1, noRate: false });
  assert.deepEqual(resolveHours(rates, 's', 'b'), { hours: 3, noRate: false });
  assert.deepEqual(resolveHours(rates, 'only', 'b'), { hours: 5, noRate: false });
  assert.deepEqual(resolveHours(rates, 'unknown', 'q'), { hours: 7, noRate: false });
  assert.deepEqual(resolveHours({ s: { stages: { a: 1 } } }, 's', 'q'), { hours: 0, noRate: true });
});

// ---- intent scope ----
test('FR2.1/FR2.4: scope is read from intents.json; a missing scope is default', () => {
  const t = tmp();
  try {
    put(
      join(t.base, 'aidlc', 'spaces', 'default', 'intents', 'intents.json'),
      JSON.stringify([{ dirName: 'a', scope: 'poc' }, { dirName: 'b' }, { dirName: 'c', scope: ' ' }]),
    );
    const m = readIntentScopes(t.base, 'default');
    assert.equal(m.get('a'), 'poc');
    assert.equal(m.get('b'), 'default');
    assert.equal(m.get('c'), 'default');
    assert.equal(readIntentScopes(t.base, 'nospace').size, 0);
  } finally {
    t.cleanup();
  }
});

// ---- hours calculation and report ----
const rates = { default: { default: 0, stages: { alpha: 2, beta: 0.5 } } };
const A = {
  intent: 'i-a',
  text: audit(ev('2026-01-01T10:00:00Z', 'STAGE_STARTED', 'alpha'), ev('2026-01-01T11:00:00Z', 'STAGE_COMPLETED', 'alpha')),
};
const B = {
  intent: 'i-b',
  // beta: 2 hours (negative saving); gamma has no rate; its window is open and ends at the last timestamp
  text: audit(
    ev('2026-01-01T11:00:00Z', 'STAGE_STARTED', 'beta'),
    ev('2026-01-01T13:00:00Z', 'STAGE_COMPLETED', 'beta'),
    ev('2026-01-01T13:00:00Z', 'STAGE_STARTED', 'gamma'),
    ev('2026-01-01T14:00:00Z', 'STAGE_STARTED', 'delta'),
  ),
};
const onlyAlphaBeta = { default: { stages: { alpha: 2, beta: 0.5 } } };

test('FR3.2/FR3.4/FR3.5: saved = manual - elapsed, negatives kept, no rate flagged, open window ends at last timestamp', () => {
  const h = computeHours([A, B], new Map(), onlyAlphaBeta);
  const by = (s) => h.rows.find((r) => r.stage === s);
  assert.deepEqual([by('alpha').manual, by('alpha').actual, by('alpha').saved], [2, 1, 1]);
  assert.equal(by('beta').saved, 0.5 - 2);
  assert.equal(by('gamma').noRate, true);
  assert.equal(by('gamma').actual, 1);
  assert.equal(by('delta').actual, 0);
  assert.equal(h.total.noRateCount, 2);
  assert.equal(h.total.saved, 1 + (0.5 - 2) + -1 + 0);
  assert.match(hoursHeadline(h.total), /Leaves out 2 stages without a rate/);
});

test('FR3.1/FR3.3/NFR1/NFR2: columns, subtotals, total, stable output, same credit figures', () => {
  const recs = [{ timestamp: Date.parse('2026-01-01T10:30:00Z'), credits: 1.5 }];
  const totals = attributeIntents([A, B], recs);
  const h = computeHours([A, B], new Map(), rates);
  const text = formatIntentsReport(totals, h);
  assert.equal(text, formatIntentsReport(attributeIntents([A, B], recs), computeHours([A, B], new Map(), rates)));
  assert.match(text, /^intent +stage +Kiro credits +total dollars \(est\.\) +manual hours +actual hours +saved hours +adjusted manual hours +COCOMO hours +adjusted saved hours$/m);
  assert.match(text, /^i-a \(no complexity\) +alpha +1\.500 +0\.03 +2\.00 +1\.00 +1\.00 +2\.00 +n\/a +1\.00$/m);
  assert.match(text, /^ +subtotal +1\.500 +0\.03 +2\.00 +1\.00 +1\.00 +2\.00 +n\/a +1\.00$/m);
  assert.match(text, /^ +TOTAL +1\.500 +0\.03 +2\.50 +4\.00 +-1\.50 +2\.50 +n\/a +-1\.50$/m);
  assert.doesNotMatch(text, /^\s*(\S+: )?COCOMO hours:/m);
  // credit figures are those of the old layout
  assert.match(formatIntentsReport(totals), /i-a\s+alpha\s+1\.500/);
});

test('FR5.1/FR3.2/FR5.2/FR7.1: adjusted columns, clamped marker and footnote, headline with both figures', () => {
  const recs = [{ timestamp: Date.parse('2026-01-01T10:30:00Z'), credits: 1.5 }];
  const totals = attributeIntents([A, B], recs);
  const adj = new Map([['i-a', new Map([['alpha', { multiplier: 1.5 }]])], ['i-b', new Map([['beta', { multiplier: 9 }]])]]);
  const h = applyAdjustments(computeHours([A, B], new Map(), rates), adj);
  const text = formatIntentsReport(totals, h);
  assert.match(text, /^i-a \(no complexity\) +alpha +1\.500 +0\.03 +2\.00 +1\.00 +1\.00 +3\.00 +n\/a +2\.00$/m);
  assert.match(text, /alpha.* 3\.00 +n\/a +2\.00$/m);
  const betaLine = text.split('\n').find((l) => /\bbeta\b/.test(l));
  assert.match(betaLine, /\d\.\d\d\*\s+n\/a\s+-?\d+\.\d\d$/);
  assert.match(text, /^\* multiplier limited to the 0\.25 to 4\.0 range\.$/m);
  const head = hoursHeadline(h.total);
  assert.match(head, /^Estimated hours saved: /);
  assert.match(head, /Adjusted: -?\d+\.\d\d hours saved \(manual \d+\.\d\d hours\)\.$/);
  assert.doesNotMatch(formatIntentsReport(totals, computeHours([A, B], new Map(), rates)), /^\* multiplier/m);
});

function project(t, { scope, rateFile } = {}) {
  const root = join(t.base, 'project');
  const sessionsRoot = join(t.base, 'sessions');
  put(join(root, 'aidlc', 'spaces', 'default', 'intents', 'active-intent'), 'i-1');
  if (scope) put(join(root, 'aidlc', 'spaces', 'default', 'intents', 'intents.json'), JSON.stringify([{ dirName: 'i-1', scope }]));
  put(join(root, 'aidlc', 'spaces', 'default', 'intents', 'i-1', 'audit', 'a.md'), A.text.replace(/\n---\n/, '\n---\n'));
  if (rateFile) put(join(root, 'aidlc', 'stage-credits-rates.json'), JSON.stringify(rateFile));
  put(join(sessionsRoot, 'ws', 's1', 'session.json'), JSON.stringify({ workspacePaths: [root] }));
  put(
    join(sessionsRoot, 'ws', 's1', 'messages.jsonl'),
    JSON.stringify({ timestamp: '2026-01-01T10:30:00Z', payload: { type: 'usage_summary', promptTurnSummaries: [{ unit: 'credit', usage: 2 }] } }),
  );
  return { root, sessionsRoot };
}

test('FR3.3/FR6.1: report prints the headline first and honours the project file and --rates-file', () => {
  const t = tmp();
  try {
    const p = project(t, { scope: 'poc', rateFile: { poc: { stages: { alpha: 4 } } } });
    const r = runReport({ startDir: p.root, sessionsRoot: p.sessionsRoot });
    assert.equal(r.exitCode, 0);
    assert.match(r.stdout.split('\n')[0], /^Estimated hours saved: 3\.00 hours \(manual 4\.00 hours minus actual 1\.00 hours/);
    put(join(t.base, 'r2.json'), JSON.stringify({ poc: { stages: { alpha: 10 } } }));
    const r2 = runReport({ startDir: p.root, sessionsRoot: p.sessionsRoot, ratesFile: join(t.base, 'r2.json') });
    assert.match(r2.stdout.split('\n')[0], /saved: 9\.00 hours/);
    const bad = runReport({ startDir: p.root, sessionsRoot: p.sessionsRoot, ratesFile: 'missing.json' });
    assert.equal(bad.exitCode, 1);
    assert.match(bad.stderr, /missing\.json cannot be read/);
    assert.equal(bad.stdout, '');
  } finally {
    t.cleanup();
  }
});

// ---- export v2 ----
test('FR4.1/FR4.2/FR4.3/NFR2: v6 JSON and CSV round trip; v1 still parses; version 7 refused', () => {
  const exp = buildExport({
    toolVersion: '1.4.0',
    person: 'ana',
    intent: 'i',
    scope: 'poc',
    complexity: 'large',
    exportedAt: '2026-01-01T00:00:00.000Z',
    totals: { stages: [{ stage: 'a', credits: 1.5 }], outside: 0.25 },
    elapsed: new Map([['a', 2.5]]),
  });
  assert.equal(exp.format_version, 6);
  assert.equal(exp.scope, 'poc');
  assert.equal(exp.complexity, 'large');
  assert.equal(exp.stages[0].elapsed_hours, 2.5);
  for (const f of ['json', 'csv']) {
    const text = serializeExport(exp, f);
    assert.equal(text, serializeExport(exp, f));
    assert.deepEqual(parseExport(text).export, exp, f);
  }
  const v1 = { format_version: 1, tool_version: '1', person: 'a', intent: 'i', exported_at: '2026-01-01T00:00:00Z', stages: [{ stage: 'a', credits: 1 }], outside: 0 };
  const r = parseExport(JSON.stringify(v1));
  assert.equal(r.export.scope, undefined);
  assert.match(exportProblem({ ...v1, format_version: 7 }), /newer than this tool reads \(6\)/);
  assert.match(exportProblem({ ...v1, format_version: 2 }), /"scope" is missing/);
});

test('FR4.1/FR4.4: export writes scope and elapsed hours and prints the headline', () => {
  const t = tmp();
  try {
    const p = project(t, { scope: 'express' });
    const r = runExport({ startDir: p.root, sessionsRoot: p.sessionsRoot, file: 'o.json', person: 'ana', now: Date.parse('2026-01-01T12:00:00Z'), toolVersion: '1.3.0' });
    assert.equal(r.exitCode, 0);
    assert.match(r.stdout.split('\n')[0], /^Estimated hours saved:/);
    const w = runCombine({ startDir: p.root, files: ['o.json'] });
    assert.match(w.stdout, /i-1 +ana +express +/);
  } finally {
    t.cleanup();
  }
});

// ---- combine ----
const exp2 = (person, scope, hours) =>
  JSON.stringify({ format_version: 2, tool_version: '1.3.0', person, intent: 'i', scope, exported_at: '2026-01-01T00:00:00Z', stages: [{ stage: 'alpha', credits: 1, elapsed_hours: hours }], outside: 0 });
const exp1 = (person) =>
  JSON.stringify({ format_version: 1, tool_version: '1.0.0', person, intent: 'i', exported_at: '2026-01-01T00:00:00Z', stages: [{ stage: 'alpha', credits: 2 }], outside: 0 });

test('FR5.1 to FR5.4: v2 only, v1 only and mixed; blank hours and left-out note; rates change hours not credits', () => {
  const t = tmp();
  try {
    put(join(t.base, 'r.json'), JSON.stringify({ poc: { stages: { alpha: 10 } }, default: { default: 1 } }));
    put(join(t.base, 'r2.json'), JSON.stringify({ poc: { stages: { alpha: 20 } }, default: { default: 1 } }));
    put(join(t.base, 'a.json'), exp2('ana', 'poc', 4));
    put(join(t.base, 'b.json'), exp1('bob'));
    const rf = (f) => join(t.base, f);
    const v2 = runCombine({ startDir: t.base, files: ['a.json'], ratesFile: rf('r.json') });
    assert.match(v2.stdout.split('\n\n')[1], /^Estimated hours saved: 6\.00 hours/);
    assert.match(v2.stdout, /^i +ana +poc +no complexity +10\.00 +4\.00 +6\.00 +10\.00 +n\/a +6\.00$/m);
    assert.doesNotMatch(v2.stdout, /left out/);
    const v1 = runCombine({ startDir: t.base, files: ['b.json'], ratesFile: rf('r.json') });
    assert.match(v1.stdout, /not available/);
    assert.match(v1.stdout, /^1 file left out of the hours figures/m);
    const mixed = runCombine({ startDir: t.base, files: ['a.json', 'b.json'], ratesFile: rf('r.json') });
    assert.equal(mixed.exitCode, 0);
    assert.match(mixed.stdout, /TEAM TOTAL\s+3\.000/);
    assert.match(mixed.stdout, /^i +bob +$/m);
    assert.match(mixed.stdout, /^ +TEAM TOTAL +10\.00 +4\.00 +6\.00 +10\.00 +n\/a +6\.00$/m);
    assert.match(mixed.stdout, /1 file left out/);
    const other = runCombine({ startDir: t.base, files: ['a.json', 'b.json'], ratesFile: rf('r2.json') });
    assert.match(other.stdout, /TEAM TOTAL\s+3\.000/);
    assert.match(other.stdout, /^ +TEAM TOTAL +20\.00 +4\.00 +16\.00 +20\.00 +n\/a +16\.00$/m);
    assert.match(runCombine({ startDir: t.base, files: ['a.json'], ratesFile: 'zzz.json' }).stderr, /zzz\.json cannot be read/);
  } finally {
    t.cleanup();
  }
});

// ---- CLI ----
test('FR6.1/FR2.2: --rates-file is accepted by report, export and combine and refused without a path', () => {
  const t = tmp();
  try {
    const p = project(t, { scope: 'poc' });
    put(join(p.root, 'r.json'), JSON.stringify({ poc: { stages: { alpha: 7 } } }));
    const env = { cwd: p.root, sessionsRoot: p.sessionsRoot, now: Date.parse('2026-01-01T12:00:00Z'), toolVersion: '1.3.0' };
    assert.match(main(['report', '--rates-file', 'r.json'], env).stdout.split('\n')[0], /saved: 6\.00 hours/);
    assert.match(main(['--rates-file=r.json'], env).stdout.split('\n')[0], /saved: 6\.00 hours/);
    assert.equal(main(['export', 'o.json', '--person', 'ana', '--rates-file', 'r.json'], env).exitCode, 0);
    assert.match(main(['combine', 'o.json', '--rates-file', 'r.json'], env).stdout, /7\.00/);
    for (const argv of [['report', '--rates-file'], ['export', 'x.json', '--rates-file'], ['combine', 'o.json', '--rates-file=']]) {
      const r = main(argv, env);
      assert.equal(r.exitCode, 1);
      assert.match(r.stderr, /--rates-file needs a path/);
    }
    assert.match(main(['combine', 'o.json', '--wat'], env).stderr, /Unknown option: --wat/);
    assert.match(main(['report', '--rates-file', 'nope.json'], env).stderr, /nope\.json cannot be read/);
  } finally {
    t.cleanup();
  }
});

// ---- complexity levels ----
test('FR2.2: built-in small and large cover every stage and are half and double of medium', () => {
  for (const scope of ['poc', 'refactor', 'express', 'default']) {
    const e = BUILT_IN_RATES[scope];
    for (const stage of STAGES) {
      assert.equal(e.levels.small.stages[stage], e.stages[stage] / 2, `${scope}/${stage} small`);
      assert.equal(e.levels.large.stages[stage], e.stages[stage] * 2, `${scope}/${stage} large`);
    }
    assert.equal(e.levels.small.default, e.default / 2);
    assert.equal(e.levels.large.default, e.default * 2);
  }
  assert.equal(BUILT_IN_RATES.express.levels.large.stages['code-generation'], 179.2);
});

test('FR2.3/FR2.5: level value, then level default, then the medium chain; no level is medium', () => {
  const r = {
    s: { default: 3, stages: { a: 1, b: 1, c: 1 }, levels: { large: { default: 9, stages: { a: 20 } } } },
    default: { default: 7 },
  };
  assert.deepEqual(resolveHours(r, 's', 'a', 'large'), { hours: 20, noRate: false });
  assert.deepEqual(resolveHours(r, 's', 'b', 'large'), { hours: 9, noRate: false });
  assert.deepEqual(resolveHours(r, 's', 'b', 'small'), { hours: 1, noRate: false });
  assert.deepEqual(resolveHours(r, 's', 'a'), { hours: 1, noRate: false });
  assert.deepEqual(resolveHours(r, 's', 'a', 'medium'), { hours: 1, noRate: false });
  assert.deepEqual(resolveHours(r, 'zz', 'q', 'large'), { hours: 7, noRate: false });
});

test('FR2.1/FR2.6: rates file levels and complexity limits are read; bad ones are refused with names', () => {
  const ok = parseRates(
    JSON.stringify({ poc: { default: 1, levels: { large: { default: 4, stages: { a: 5 } } } }, complexity: { small_max: 5, medium_max: 9 } }),
    'r.json',
  );
  assert.deepEqual(ok.rates, { poc: { default: 1, levels: { large: { default: 4, stages: { a: 5 } } } } });
  assert.deepEqual(ok.limits, { small_max: 5, medium_max: 9 });
  assert.equal(parseRates('{"poc":{"default":1}}', 'r.json').limits, undefined);
  const err = (o) => parseRates(JSON.stringify(o), 'r.json').error;
  assert.match(err({ poc: { levels: { huge: {} } } }), /r\.json.*scope "poc" has unknown level "huge"/);
  assert.match(err({ poc: { levels: { medium: {} } } }), /level "medium" is not allowed/);
  assert.match(err({ poc: { levels: { large: { stages: { a: -1 } } } } }), /scope "poc", level "large", stage "a"/);
  assert.match(err({ poc: { levels: { small: { default: 'x' } } } }), /scope "poc", level "small" default/);
  assert.match(err({ complexity: { small_max: 9, medium_max: 5 } }), /small_max must be lower than medium_max/);
  assert.match(err({ complexity: { small_max: -1, medium_max: 5 } }), /small_max must be a number/);
  const t = tmp();
  try {
    put(join(t.base, 'aidlc', 'stage-credits-rates.json'), JSON.stringify({ complexity: { small_max: 2, medium_max: 3 }, default: { default: 1 } }));
    assert.deepEqual(loadRates({ projectDir: t.base }).limits, { small_max: 2, medium_max: 3 });
    assert.deepEqual(loadRates({ projectDir: join(t.base, 'none') }).limits, { small_max: 20, medium_max: 45 });
    put(join(t.base, 'o.json'), JSON.stringify({ default: { default: 1 } }));
    assert.deepEqual(loadRates({ projectDir: t.base, ratesFile: join(t.base, 'o.json') }).limits, { small_max: 20, medium_max: 45 });
  } finally {
    t.cleanup();
  }
});

test('FR3.1 to FR3.3: report shows the level, uses its hours and counts intents without complexity', () => {
  const t = tmp();
  try {
    const p = project(t, { scope: 'poc', rateFile: { poc: { stages: { alpha: 4 }, levels: { large: { stages: { alpha: 8 } } } }, complexity: { small_max: 0, medium_max: 1 } } });
    const run = () => runReport({ startDir: p.root, sessionsRoot: p.sessionsRoot });
    const none = run();
    assert.match(none.stdout.split('\n')[0], /manual 4\.00 hours.*1 intent had no complexity; its manual hours are the unscaled medium figures\./);
    assert.match(none.stdout, /i-1 \(no complexity\)/);
    put(
      join(p.root, 'aidlc', 'spaces', 'default', 'intents', 'i-1', 'inception', 'requirements-analysis', 'traceability.json'),
      JSON.stringify({ ids: [{ id: 'FR1' }, { id: 'FR2' }] }),
    );
    const big = run();
    assert.match(big.stdout.split('\n')[0], /manual 8\.00 hours/);
    const tableText = (s) => s.split('\n\nHow the hours are worked out:')[0];
    assert.doesNotMatch(tableText(big.stdout), /no complexity/);
    assert.match(big.stdout, /i-1 \(large\) +alpha +2\.000 +0\.04 +8\.00/);
    assert.equal(big.stdout, run().stdout);
  } finally {
    t.cleanup();
  }
});

test('FR4.4: export writes the intent level and prints it', () => {
  const t = tmp();
  try {
    const p = project(t, { scope: 'poc' });
    put(
      join(p.root, 'aidlc', 'spaces', 'default', 'intents', 'i-1', 'inception', 'requirements-analysis', 'traceability.json'),
      JSON.stringify({ ids: [{ id: 'FR1' }] }),
    );
    const r = runExport({ startDir: p.root, sessionsRoot: p.sessionsRoot, file: 'o.json', person: 'ana', now: Date.parse('2026-01-01T12:00:00Z'), toolVersion: '1.4.0' });
    assert.equal(r.exitCode, 0);
    assert.match(r.stdout, /Intent: i-1 \(small\)/);
    const w = runCombine({ startDir: p.root, files: ['o.json'] });
    assert.match(w.stdout, /^i-1 +ana +poc +small /m);
  } finally {
    t.cleanup();
  }
});

test('FR5.1 to FR5.3: combine uses each v3 level; v2 and empty-level v3 are marked no complexity', () => {
  const t = tmp();
  try {
    const v3 = (person, complexity) =>
      JSON.stringify({ format_version: 3, tool_version: '1.4.0', person, intent: 'i', scope: 'poc', complexity, exported_at: '2026-01-01T00:00:00Z', stages: [{ stage: 'alpha', credits: 1, elapsed_hours: 1 }], outside: 0 });
    put(join(t.base, 'r.json'), JSON.stringify({ poc: { stages: { alpha: 10 }, levels: { small: { stages: { alpha: 5 } }, large: { stages: { alpha: 20 } } } } }));
    put(join(t.base, 'big.json'), v3('ana', 'large'));
    put(join(t.base, 'small.json'), v3('bob', 'small'));
    put(join(t.base, 'none.json'), v3('cy', ''));
    put(join(t.base, 'old.json'), exp2('dee', 'poc', 1));
    const ratesFile = join(t.base, 'r.json');
    const r = runCombine({ startDir: t.base, files: ['big.json', 'small.json', 'none.json', 'old.json'], ratesFile });
    assert.equal(r.exitCode, 0);
    assert.match(r.stdout, /^i +ana +poc +large +20\.00 +1\.00 +19\.00 +20\.00 +n\/a +19\.00$/m);
    assert.match(r.stdout, /^i +bob +poc +small +5\.00 +1\.00 +4\.00 +5\.00 +n\/a +4\.00$/m);
    assert.match(r.stdout, /^i +cy +poc +no complexity +10\.00 +1\.00 +9\.00 +10\.00 +n\/a +9\.00$/m);
    assert.match(r.stdout, /^i +dee +poc +no complexity +10\.00 +1\.00 +9\.00 +10\.00 +n\/a +9\.00$/m);
    assert.match(r.stdout, /2 intents had no complexity/);
    assert.match(r.stdout, /TEAM TOTAL +45\.00 +4\.00 +41\.00/);
    assert.match(r.stdout, /TEAM TOTAL\s+4\.000/);
  } finally {
    t.cleanup();
  }
});

test('FR2.3/FR2.4/FR4.2/FR5.1: cocomo is computed once per intent, split by lines, intents apart, export holds the shares', async () => {
  const { cocomoHours, DEFAULT_COCOMO } = await import('../src/cocomo.mjs');
  const T = (n) => `2026-01-01T0${n}:00:00Z`;
  const aud = (intent) => ({
    intent,
    text: audit(
      ev(T(1), 'STAGE_STARTED', 'alpha'),
      ev(T(2), 'STAGE_COMPLETED', 'alpha'),
      ev(T(3), 'STAGE_STARTED', 'beta'),
      ev(T(4), 'STAGE_COMPLETED', 'beta'),
      ev(T(5), 'STAGE_STARTED', 'gamma'),
      ev(T(6), 'STAGE_COMPLETED', 'gamma'),
    ),
  });
  const sizes = new Map([
    ['i-1', new Map([['alpha', 3000], ['beta', 1000]])],
    ['i-2', new Map([['alpha', 200]])],
  ]);
  const run = () => computeHours([aud('i-1'), aud('i-2')], new Map(), BUILT_IN_RATES, undefined, { settings: DEFAULT_COCOMO, sizes });
  const { rows, total } = run();
  const get = (i, s) => rows.find((r) => r.intent === i && r.stage === s).cocomo;
  const fig1 = cocomoHours(4000);
  assert.ok(Math.abs(get('i-1', 'alpha') - (fig1 * 3) / 4) < 1e-9);
  assert.ok(Math.abs(get('i-1', 'beta') - fig1 / 4) < 1e-9);
  assert.equal(get('i-1', 'gamma'), null);
  assert.ok(Math.abs(get('i-2', 'alpha') - cocomoHours(200)) < 1e-9);
  assert.equal(get('i-2', 'beta'), null);
  assert.ok(Math.abs(total.cocomo - (fig1 + cocomoHours(200))) < 1e-9);
  assert.equal(Object.hasOwn(total, 'cocomoCount'), false);
  assert.equal(Object.hasOwn(total, 'stageCount'), false);
  assert.ok(fig1 > cocomoHours(3000) + cocomoHours(1000));
  // identical across two runs
  assert.deepEqual(run(), run());
  // the report: intent subtotal is the intent figure, count line unchanged in shape
  const text = formatIntentsReport(
    attributeIntents([aud('i-1')], []),
    applyAdjustments(computeHours([aud('i-1')], new Map(), BUILT_IN_RATES, undefined, { settings: DEFAULT_COCOMO, sizes }), null),
  );
  assert.match(text, new RegExp(`^ +subtotal .* ${fig1.toFixed(2).replace('.', '\\.')} +[\\d.-]+$`, 'm'));
  assert.doesNotMatch(text, /^\s*(\S+: )?COCOMO hours:/m);
  assert.match(text, new RegExp(`^ +TOTAL .* ${fig1.toFixed(2).replace('.', '\\.')} +[\\d.-]+$`, 'm'));
  // export stores the shares
  const exp = buildExport({
    toolVersion: '1.7.0',
    person: 'p',
    intent: 'i-1',
    exportedAt: '2026-01-01T00:00:00Z',
    totals: { stages: [{ stage: 'alpha', credits: 1 }, { stage: 'beta', credits: 1 }], outside: 0 },
    cocomo: new Map(rows.filter((r) => r.intent === 'i-1').map((r) => [r.stage, r.cocomo])),
  });
  assert.ok(Math.abs(exp.stages[0].cocomo_hours - (fig1 * 3) / 4) < 1e-9);
  assert.ok(Math.abs(exp.stages[1].cocomo_hours - fig1 / 4) < 1e-9);
});

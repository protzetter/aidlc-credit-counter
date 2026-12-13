import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, realpathSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { explainHtml, explainModel, explainText as rawText } from '../src/explain.mjs';
import { DEFAULT_COCOMO, cocomoHours, parseCocomo } from '../src/cocomo.mjs';
import { DEFAULT_LIMITS, BOOTSTRAP_STAGES } from '../src/complexity.mjs';
import { BUILT_IN_RATES, loadRates } from '../src/rates.mjs';
import { runCombine, runExport, runReport } from '../src/actions.mjs';

// The text wraps long sentences; most checks read a sentence, so they join the wrapped lines first.
const flat = (t) => t.replace(/\n {2}/g, ' ');
const explainText = (m) => flat(rawText(m));
const TITLE = 'How the hours are worked out';
const BLOCK = `\n\n${TITLE}:\n`;

// ---- pure model, text and page ----
const reportRow = (over = {}) => ({ intent: 'i-1', level: 'medium', stagePoints: 6, idPoints: 20, lines: 1200, cocomo: 50, noRate: 0, ...over });
const reportModel = (over = {}) =>
  explainModel({
    kind: 'report',
    hoursSource: { kind: 'built-in', builtInHours: true },
    limits: DEFAULT_LIMITS,
    cocomo: DEFAULT_COCOMO,
    adjustments: 'none',
    rows: [reportRow()],
    ...over,
  });
const combineModel = (over = {}) =>
  explainModel({
    kind: 'combine',
    hoursSource: { kind: 'built-in', builtInHours: true },
    adjustments: 'file',
    rows: [{ intent: 'i-1', person: 'ana', scope: 'poc', level: 'small', cocomo: 12.5 }],
    ...over,
  });

test('FR1.1/FR2.1 to FR2.7: the text starts with an empty line and the title, and holds every definition', () => {
  const t = explainText(reportModel());
  assert.ok(t.startsWith(`\n${TITLE}:\n`));
  assert.match(t, /manual h: the hours the stage would take done by hand/);
  assert.match(t, /marked no rate/);
  assert.match(t, /small, medium or large.*\(not the 3 bootstrap stages\) plus its requirement IDs/s);
  assert.equal(BOOTSTRAP_STAGES.length, 3);
  assert.match(t, /no complexity: the intent has no requirements traceability/);
  assert.match(t, /actual h: the elapsed time/);
  assert.match(t, /saved h = manual h minus actual h; an estimate that may be negative/);
  assert.match(t, /adj manual h: manual h times the stage's multiplier .*--no-llm-adjust.*0\.25 to 4\.0; the \* marks a limited one/s);
  assert.match(t, /adj saved h = adj manual h minus actual h/);
  assert.match(t, /PM = A x KLOC\^B x EM.*hours = PM x hours per person-month/s);
  assert.match(t, /once per intent.*shared over its stages by their lines.*subtotal/s);
  assert.match(t, /reference only, not part of saved h, adj saved h or the headline.*rough below about 2,000 lines/s);
  assert.match(t, /n\/a: the stage \(or intent\) has no lines written/);
});

test('FR2.8: the combine lines appear only for combine', () => {
  const c = explainText(combineModel());
  assert.match(c, /manual hours are recomputed from the hours table in effect for this run, using each export's scope and complexity level/);
  assert.match(c, /cocomo h and the multipliers are taken from the exports as their authors computed them/);
  assert.match(c, /n\/a: the export has no figure/);
  const r = explainText(reportModel());
  assert.doesNotMatch(r, /recomputed from the hours table/);
  assert.doesNotMatch(r, /as their authors computed/);
});

test('FR3.1/FR3.3/FR5.2: the three hours sources are named by kind, with no path', () => {
  const built = explainText(reportModel());
  assert.match(built, /Hours table: the built-in table \(small is half and large is double the medium hours\)\./);
  const project = explainText(reportModel({ hoursSource: { kind: 'project', builtInHours: false } }));
  assert.match(project, /Hours table: the project's rates file\./);
  assert.doesNotMatch(project, /small is half/);
  const flag = explainText(reportModel({ hoursSource: { kind: 'flag', builtInHours: false } }));
  assert.match(flag, /Hours table: the file given with --rates-file\./);
  const only = explainText(reportModel({ hoursSource: { kind: 'project', builtInHours: true } }));
  assert.match(only, /the project's rates file holds only cocomo, assistant or complexity settings, so the built-in table applies/);
  for (const t of [built, project, flag, only, explainText(combineModel())]) {
    assert.doesNotMatch(t, /stage-credits-rates|\.json|[A-Za-z]:\\|\/Users|\/tmp/);
  }
});

test('FR3.2/FR3.4: the limits and the COCOMO settings follow the settings given', () => {
  const nominal = explainText(reportModel());
  assert.match(nominal, /Complexity limits: small up to 20 points, medium up to 45, large above\./);
  assert.match(nominal, /COCOMO: A 2\.94, exponent B 1\.0997 \(scale-factor sum 18\.97\), effort multipliers product 1\.00, 152/);
  assert.match(nominal, /All scale factors and effort multipliers are nominal\./);
  const { settings } = parseCocomo({ a: 3.5, hours_per_person_month: 160, scale: { PREC: 'low' }, multipliers: { RELY: 'high', SCED: 'very_low' } }, 'x');
  const odd = explainText(reportModel({ limits: { small_max: 5, medium_max: 9 }, cocomo: settings }));
  assert.match(odd, /small up to 5 points, medium up to 9, large above/);
  assert.match(odd, /COCOMO: A 3\.5, .* 160 hours per person-month/s);
  assert.match(odd, /Not nominal: PREC low, RELY high, SCED very low\. All others are nominal\./);
  assert.doesNotMatch(odd, /All scale factors and effort multipliers are nominal/);
  assert.doesNotMatch(explainText(combineModel()), /COCOMO: A|Complexity limits/);
});

test('FR3.5: the three adjustments states', () => {
  assert.match(explainText(reportModel({ adjustments: 'file' })), /Adjustments: multipliers from an adjustments file\./);
  assert.match(explainText(reportModel({ adjustments: 'off' })), /Adjustments: off \(--no-llm-adjust\), every multiplier is 1\./);
  assert.match(explainText(reportModel({ adjustments: 'none' })), /Adjustments: none, every multiplier is 1\./);
});

test('FR4.1/FR5.4: the per-intent line has the points split, level, lines, cocomo figure and the no-rate count', () => {
  const t = explainText(
    reportModel({
      rows: [
        reportRow({ intent: 'a', cocomo: 1234.5678, lines: 1200.4, noRate: 2 }),
        reportRow({ intent: 'b', level: null, idPoints: null, stagePoints: 3, lines: null, cocomo: null }),
        reportRow({ intent: 'c', stagePoints: 1, idPoints: 1, level: 'small', noRate: 1 }),
      ],
    }),
  );
  assert.match(t, /^- a: 26 points = 6 stages \+ 20 IDs, medium; lines: 1200; cocomo: 1234\.57 h; 2 stages without a rate$/m);
  assert.match(t, /^- b: no complexity; lines: none; cocomo: n\/a$/m);
  assert.match(t, /^- c: 2 points = 1 stage \+ 1 ID, small; lines: 1200; cocomo: 50\.00 h; 1 stage without a rate$/m);
});

test('FR4.2: the combine rows have the scope, the level and the cocomo total', () => {
  const t = explainText(
    combineModel({
      rows: [
        { intent: 'i-1', person: 'ana', scope: 'poc', level: 'small', cocomo: 12.5 },
        { intent: 'i-1', person: 'bob', scope: 'express', level: null, cocomo: null },
      ],
    }),
  );
  assert.match(t, /^Inputs per intent and person:$/m);
  assert.match(t, /^- i-1 \/ ana: scope poc, small, cocomo h 12\.50$/m);
  assert.match(t, /^- i-1 \/ bob: scope express, no complexity, cocomo h n\/a$/m);
  assert.doesNotMatch(t.split('Inputs per intent and person:')[1], /points|lines:/);
});

test('FR1.3/FR5.2/FR5.3: the page section has an h2, a table with a caption and scope cells, and escapes every name', () => {
  const bad = '<b>"x"&\'</b>';
  const h = explainHtml(reportModel({ rows: [reportRow({ intent: bad })] }));
  assert.ok(h.startsWith(`<h2>${TITLE}</h2>`));
  assert.match(h, /<caption>Inputs per intent<\/caption>/);
  assert.match(h, /<th scope="col"[^>]*>points<\/th>/);
  assert.match(h, /<th scope="row">&lt;b&gt;&quot;x&quot;&amp;&#39;&lt;\/b&gt;<\/th>/);
  assert.doesNotMatch(h, /<b>/);
  assert.doesNotMatch(h, /<script/);
  assert.match(h, /<ul>[\s\S]*<li>manual h:/);
  const c = explainHtml(combineModel({ rows: [{ intent: 'i', person: bad, scope: 'poc', level: null, cocomo: null }] }));
  assert.match(c, /<caption>Inputs per intent and person<\/caption>/);
  assert.match(c, /<th scope="col"[^>]*>scope<\/th>/);
  assert.match(c, /&lt;b&gt;/);
  assert.doesNotMatch(c, /<b>/);
});

test('FR5.1/NFR2/NFR5: the same model gives the same text, within the line budget and width', () => {
  const rows = [reportRow({ intent: 'i-1' }), reportRow({ intent: 'i-22' }), reportRow({ intent: 'i-333', level: null, idPoints: null, lines: null, cocomo: null })];
  const text = rawText(reportModel({ rows }));
  assert.equal(text, rawText(reportModel({ rows })));
  assert.equal(explainHtml(reportModel({ rows })), explainHtml(reportModel({ rows })));
  const lines = text.split('\n').slice(1);
  assert.ok(lines.length <= 26 + rows.length, `${lines.length} lines`);
  for (const l of lines) assert.ok(l.length <= 100, l);
  const combine = rawText(combineModel()).split('\n').slice(1);
  assert.ok(combine.length <= 26 + 1, `${combine.length} lines`);
  for (const l of combine) assert.ok(l.length <= 100, l);
});

// ---- the hours source kind (loadRates) ----
function tmp() {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'asc-explain-')));
  return { base, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}
function put(file, text) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
}

test('FR3.1/FR3.3: loadRates gives the kind and whether the built-in hours apply', () => {
  const t = tmp();
  try {
    const none = loadRates({ projectDir: t.base });
    assert.equal(none.kind, 'built-in');
    assert.equal(none.builtInHours, true);
    assert.equal(none.rates, BUILT_IN_RATES);
    put(join(t.base, 'aidlc', 'stage-credits-rates.json'), JSON.stringify({ poc: { default: 2 } }));
    const project = loadRates({ projectDir: t.base });
    assert.equal(project.kind, 'project');
    assert.equal(project.builtInHours, false);
    assert.equal(project.source, 'aidlc/stage-credits-rates.json');
    put(join(t.base, 'r.json'), JSON.stringify({ poc: { default: 3 } }));
    const flag = loadRates({ projectDir: t.base, ratesFile: 'r.json' });
    assert.equal(flag.kind, 'flag');
    assert.equal(flag.builtInHours, false);
    assert.equal(flag.source, 'r.json');
    put(join(t.base, 'aidlc', 'stage-credits-rates.json'), JSON.stringify({ cocomo: { a: 4 } }));
    const only = loadRates({ projectDir: t.base });
    assert.equal(only.kind, 'project');
    assert.equal(only.builtInHours, true);
    assert.equal(only.rates, BUILT_IN_RATES);
    assert.equal(loadRates({ projectDir: t.base, ratesFile: 'nope.json' }).error !== undefined, true);
  } finally {
    t.cleanup();
  }
});

// ---- report, combine and export ----
const NOW_AUDIT = [
  '**Timestamp**: 2026-01-01T10:00:00Z\n**Event**: STAGE_STARTED\n**Stage**: alpha\n',
  '**Timestamp**: 2026-01-01T10:10:00Z\n**Event**: STAGE_COMPLETED\n**Stage**: alpha\n',
  '**Timestamp**: 2026-01-01T10:20:00Z\n**Event**: STAGE_STARTED\n**Stage**: beta\n',
].join('\n---\n');
const usage = (ts, credits) =>
  JSON.stringify({ timestamp: ts, payload: { type: 'usage_summary', promptTurnSummaries: [{ unit: 'credit', usage: credits }] } });
const writeCall = (id, ts, path, text) =>
  JSON.stringify({ timestamp: ts, payload: { type: 'tool_call', toolCallId: id, toolName: 'fs_write', args: { path, text } } });

function fixture() {
  const t = tmp();
  const root = join(t.base, 'project');
  const sessionsRoot = join(t.base, 'kiro-sessions');
  const intents = join(root, 'aidlc', 'spaces', 'default', 'intents');
  put(join(intents, 'active-intent'), 'i-1\n');
  put(join(intents, 'i-1', 'audit', 'a.md'), NOW_AUDIT);
  const s = join(sessionsRoot, 'ws', 's1');
  put(join(s, 'session.json'), JSON.stringify({ workspacePaths: [root] }));
  put(join(s, 'messages.jsonl'), [usage('2026-01-01T10:05:00.000Z', 1.5), usage('2026-01-01T10:15:00.000Z', 0.25)].join('\n'));
  return { ...t, root, sessionsRoot, intents };
}
const withWrites = (f) => {
  const file = join(f.sessionsRoot, 'ws', 's1', 'messages.jsonl');
  const extra = writeCall('w1', '2026-01-01T10:02:00.000Z', join(f.root, 'src', 'a.js'), 'x\n'.repeat(120));
  writeFileSync(file, `${readFileSync(file, 'utf8')}\n${extra}`);
};
const traceability = (f, n) =>
  put(join(f.intents, 'i-1', 'inception', 'requirements-analysis', 'traceability.json'), JSON.stringify({ ids: Array.from({ length: n }, (_, i) => ({ id: `FR${i + 1}` })) }));
const report = (f, extra = {}) => runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, ...extra });

test('FR1.1/FR1.5/FR4.1/FR4.3: report text is the old output then the block; its figures agree with the table', () => {
  const f = fixture();
  try {
    withWrites(f);
    traceability(f, 2);
    const r = report(f);
    assert.equal(r.exitCode, 0);
    const [table, block] = r.stdout.split(BLOCK);
    assert.ok(block, 'has the block');
    assert.ok(r.stdout.endsWith(block));
    assert.match(table, /TOTAL +[\d.]+ /);
    assert.doesNotMatch(table, /How the hours/);
    const fig = cocomoHours(120).toFixed(2);
    assert.match(table, new RegExp(`^ +subtotal +1\\.500 .* ${fig.replace('.', '\\.')} +[\\d.-]+$`, 'm'));
    assert.match(block, new RegExp(`^- i-1: 4 points = 2 stages \\+ 2 IDs, small; lines: 120; cocomo: ${fig.replace('.', '\\.')} h$`, 'm'));
    assert.match(table, /i-1 \(small\)/);
    assert.match(block, /Hours table: the built-in table/);
    assert.match(block, /Adjustments: none/);
    assert.equal(r.stdout, report(f).stdout);
  } finally {
    f.cleanup();
  }
});

test('FR4.1: an intent without traceability shows no complexity; one without writes shows none and n/a', () => {
  const f = fixture();
  try {
    const r = report(f);
    assert.match(r.stdout, /^- i-1: no complexity; lines: none; cocomo: n\/a$/m);
    assert.match(r.stdout, /i-1 \(no complexity\)/);
  } finally {
    f.cleanup();
  }
});

test('FR3.1/FR3.5: report names the rates file kind and the adjustments state, without a path', () => {
  const f = fixture();
  try {
    put(join(f.root, 'aidlc', 'stage-credits-rates.json'), JSON.stringify({ cocomo: { a: 5.88 } }));
    const only = flat(report(f).stdout);
    assert.match(only, /the project's rates file holds only cocomo, assistant or complexity settings, so the built-in table applies/);
    assert.match(only, /COCOMO: A 5\.88/);
    put(join(f.root, 'rates-x.json'), JSON.stringify({ poc: { default: 2 }, default: { default: 1 } }));
    const flag = report(f, { ratesFile: 'rates-x.json', noAdjust: true }).stdout;
    assert.match(flag, /Hours table: the file given with --rates-file\./);
    assert.match(flag, /Adjustments: off \(--no-llm-adjust\)/);
    assert.doesNotMatch(flag.split(BLOCK)[1], /rates-x|stage-credits|\.json/);
    put(join(f.root, 'aidlc', 'stage-credits-adjustments.json'), JSON.stringify({ format_version: 1, intents: { 'i-1': { alpha: { multiplier: 2 } } } }));
    assert.match(report(f, { ratesFile: 'rates-x.json' }).stdout, /Adjustments: multipliers from an adjustments file\./);
  } finally {
    f.cleanup();
  }
});

test('FR1.3/FR1.5: the report page ends with the section after the charts and before the notes', () => {
  const f = fixture();
  try {
    withWrites(f);
    const r = report(f, { html: 'out.html' });
    assert.equal(r.exitCode, 0);
    assert.equal(r.stdout, report(f).stdout);
    const page = readFileSync(join(f.root, 'out.html'), 'utf8');
    const at = page.indexOf(`<h2>${TITLE}</h2>`);
    assert.ok(at > page.indexOf('<h2 id="per-intent">Per intent</h2>'));
    assert.ok(at > page.lastIndexOf('<svg') || page.lastIndexOf('<svg') < 0);
    assert.ok(at < page.indexOf('</main>'));
    assert.match(page, /<caption>Inputs per intent<\/caption>/);
    assert.equal(page.split(`<h2>${TITLE}</h2>`).length, 2);
    report(f, { html: 'out2.html' });
    assert.equal(page, readFileSync(join(f.root, 'out2.html'), 'utf8'));
  } finally {
    f.cleanup();
  }
});

test('NFR1: a bad rates file or an unknown intent still fails the same way, with no block', () => {
  const f = fixture();
  try {
    put(join(f.root, 'bad.json'), '{ nope');
    const bad = report(f, { ratesFile: 'bad.json' });
    assert.equal(bad.exitCode, 1);
    assert.equal(bad.stdout, '');
    assert.match(bad.stderr, /not valid JSON/);
    const unknown = report(f, { intents: ['zzz'] });
    assert.equal(unknown.exitCode, 1);
    assert.equal(unknown.stdout, '');
    assert.match(unknown.stderr, /Unknown intent: zzz/);
  } finally {
    f.cleanup();
  }
});

const exportFile = (person, intent, { version = 5, scope = 'poc', complexity = '', cocomo = 12.5 } = {}) =>
  JSON.stringify({
    format_version: version,
    tool_version: '1',
    person,
    intent,
    scope,
    complexity,
    exported_at: '2026-01-01T00:00:00Z',
    stages: [
      { stage: 'alpha', credits: 1, elapsed_hours: 1, multiplier: 1, ...(version >= 5 ? { cocomo_hours: cocomo } : {}) },
      { stage: 'beta', credits: 1, elapsed_hours: 1, multiplier: 1, ...(version >= 5 ? { cocomo_hours: null } : {}) },
    ],
    outside: 0,
  });

test('FR1.2/FR1.3/FR2.8/FR4.2: combine ends with the block, one row per intent and person, and the page has the section', () => {
  const t = tmp();
  try {
    put(join(t.base, 'a.json'), exportFile('ana', 'i-1', { complexity: 'small' }));
    put(join(t.base, 'b.json'), exportFile('bob', 'i-1', { version: 4, scope: 'express' }));
    put(join(t.base, 'old.json'), JSON.stringify({ format_version: 1, tool_version: '1', person: 'cy', intent: 'i-1', exported_at: '2026-01-01T00:00:00Z', stages: [{ stage: 'alpha', credits: 1 }], outside: 0 }));
    const r = runCombine({ startDir: t.base, files: ['a.json', 'b.json', 'old.json'], html: 'c.html' });
    assert.equal(r.exitCode, 0);
    const [table, raw] = r.stdout.split(BLOCK);
    const block = flat(raw);
    assert.match(table, /TEAM TOTAL/);
    assert.match(table, /1 file left out of the hours figures/);
    assert.ok(r.stdout.endsWith(raw));
    assert.match(block, /^- i-1 \/ ana: scope poc, small, cocomo h 12\.50$/m);
    assert.match(block, /^- i-1 \/ bob: scope express, no complexity, cocomo h n\/a$/m);
    assert.doesNotMatch(block, /cy/);
    assert.match(block, /recomputed from the hours table in effect for this run/);
    assert.doesNotMatch(block, /COCOMO: A/);
    const page = readFileSync(join(t.base, 'c.html'), 'utf8');
    const at = page.indexOf(`<h2>${TITLE}</h2>`);
    assert.ok(at > page.indexOf('<h2>Estimated hours</h2>'));
    assert.ok(at < page.indexOf('<p>1 file left out of the hours figures'));
    assert.match(page, /<caption>Inputs per intent and person<\/caption>/);
    assert.equal(r.stdout, runCombine({ startDir: t.base, files: ['a.json', 'b.json', 'old.json'] }).stdout);
  } finally {
    t.cleanup();
  }
});

test('FR1.2: combine with only v1 exports prints "not available" and no block, in text and page', () => {
  const t = tmp();
  try {
    put(join(t.base, 'old.json'), JSON.stringify({ format_version: 1, tool_version: '1', person: 'cy', intent: 'i-1', exported_at: '2026-01-01T00:00:00Z', stages: [{ stage: 'alpha', credits: 1 }], outside: 0 }));
    const r = runCombine({ startDir: t.base, files: ['old.json'], html: 'o.html' });
    assert.match(r.stdout, /Estimated hours saved: not available \(no export has hours\)\./);
    assert.doesNotMatch(r.stdout, /How the hours/);
    assert.doesNotMatch(readFileSync(join(t.base, 'o.html'), 'utf8'), /How the hours/);
  } finally {
    t.cleanup();
  }
});

test('FR5.2: combine escapes a person name on the page; --rates-file and --no-llm-adjust are named without a path', () => {
  const t = tmp();
  try {
    put(join(t.base, 'a.json'), exportFile('<img src=x>', 'i-1'));
    put(join(t.base, 'secret-rates.json'), JSON.stringify({ poc: { default: 2 } }));
    const r = runCombine({ startDir: t.base, files: ['a.json'], html: 'c.html', ratesFile: join(t.base, 'secret-rates.json'), noAdjust: true });
    assert.match(r.stdout, /the file given with --rates-file/);
    assert.match(r.stdout, /--no-llm-adjust, every multiplier is 1/);
    assert.doesNotMatch(r.stdout.split(BLOCK)[1], /secret-rates/);
    const page = readFileSync(join(t.base, 'c.html'), 'utf8');
    const section = page.slice(page.indexOf(`<h2>${TITLE}</h2>`));
    assert.doesNotMatch(section, /<img/);
    assert.match(section, /&lt;img src=x&gt;/);
    assert.doesNotMatch(section.split('</main>')[0], /secret-rates/);
  } finally {
    t.cleanup();
  }
});

test('FR1.4: export keeps its one-line summary and its file has no block', () => {
  const f = fixture();
  try {
    withWrites(f);
    const r = runExport({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'o.json', person: 'ana', now: Date.parse('2026-01-01T12:00:00Z'), toolVersion: '1.10.0' });
    assert.equal(r.exitCode, 0);
    assert.doesNotMatch(r.stdout, /How the hours|Settings in effect/);
    assert.match(r.stdout, /\nHours \(estimate\): manual [\d.]+, actual [\d.]+, saved [\d.-]+; adjusted manual [\d.]+, adjusted saved [\d.-]+\n\nExport written to o\.json$/);
    assert.ok(existsSync(join(f.root, 'o.json')));
    const file = readFileSync(join(f.root, 'o.json'), 'utf8');
    assert.doesNotMatch(file, /How the hours|worked out/);
    assert.equal(JSON.parse(file).format_version, 5);
    const csv = runExport({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'o.csv', person: 'ana', now: Date.parse('2026-01-01T12:00:00Z'), toolVersion: '1.10.0' });
    assert.doesNotMatch(readFileSync(join(f.root, 'o.csv'), 'utf8'), /How the hours/);
    assert.doesNotMatch(csv.stdout, /How the hours/);
  } finally {
    f.cleanup();
  }
});

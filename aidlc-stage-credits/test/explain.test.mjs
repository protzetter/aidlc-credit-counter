import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, realpathSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EXPLAIN_HEADINGS, RATES_EXAMPLE, explainHtml, explainModel, explainText as rawText } from '../src/explain.mjs';
import { DEFAULT_COCOMO, cocomoHours, parseCocomo } from '../src/cocomo.mjs';
import { DEFAULT_LIMITS, BOOTSTRAP_STAGES } from '../src/complexity.mjs';
import { BUILT_IN_RATES, STAGES, builtInCounts, loadRates, parseRates } from '../src/rates.mjs';
import { runCalibrate, runCombine, runDashboard, runExport, runReport } from '../src/actions.mjs';

// The text wraps long sentences; most checks read a sentence, so they join the wrapped lines first
// (a bullet continues on a line indented by two spaces).
const flat = (t) => t.replace(/\n {2,}/g, ' ');
const explainText = (m) => flat(rawText(m));
const TITLE = 'How the hours are worked out';
const BLOCK = `\n\n${TITLE}:\n`;
const H = EXPLAIN_HEADINGS;

// ---- pure model, text and page ----
test('BR5.3: the part on the Claude Code figures is added after the five parts only when Claude Code data exists', () => {
  const claude = { origin: 'built-in', asOf: '2026-12-30', source: 'a price list', creditCost: 0.02 };
  const without = explainModel({ kind: 'report', hoursSource: { kind: 'built-in', builtInHours: true }, limits: DEFAULT_LIMITS, cocomo: DEFAULT_COCOMO, adjustments: 'none', rows: [reportRow()], stageRows: [stageRow()] });
  const withIt = explainModel({ kind: 'report', hoursSource: { kind: 'built-in', builtInHours: true }, limits: DEFAULT_LIMITS, cocomo: DEFAULT_COCOMO, adjustments: 'none', rows: [reportRow()], stageRows: [stageRow()], claude });
  assert.equal(without.claude, null);
  assert.doesNotMatch(explainText(without), /About the Claude Code figures/);
  assert.doesNotMatch(explainHtml(without), /About the Claude Code figures/);
  const text = explainText(withIt);
  assert.ok(text.indexOf(`${H.inputs}:`) < text.indexOf(`${H.claude}:`), 'the new part comes last');
  assert.match(text, /built-in table \(a price list\), as of 2026-12-30/);
  assert.match(text, /no price: a model that matches no prefix keeps its tokens/);
  assert.match(text, /partial also marks a record with a token count that was missing/);
  assert.match(text, /n\/a: the tool has no record in that stage/);
  assert.match(text, /total dollars \(est\.\): Kiro credits times the credit cost \(0\.02 per credit/);
  const html = explainHtml(withIt);
  assert.match(html, /<h3>About the Claude Code figures<\/h3>/);
  assert.ok(html.indexOf(`<h3>${H.inputs}</h3>`) < html.indexOf(`<h3>${H.claude}</h3>`));
});

test('BR5.3/BR3.4: a Claude Code only run does not name Kiro in the part; a rates file with prices says so; an export run names the exports', () => {
  const base = { kind: 'report', hoursSource: { kind: 'built-in', builtInHours: true }, limits: DEFAULT_LIMITS, cocomo: DEFAULT_COCOMO, adjustments: 'none', rows: [reportRow()], stageRows: [stageRow()] };
  const only = explainText(explainModel({ ...base, claude: { origin: 'built-in', asOf: '2026-12-30', source: 's', creditCost: 0.02, kiro: false } }));
  assert.doesNotMatch(only, /Kiro/);
  const mixed = explainText(explainModel({ ...base, claude: { origin: 'built-in and rates file', asOf: '2026-12-30', source: 's', creditCost: 0.02 } }));
  assert.match(mixed, /with entries replaced by the rates file/);
  const fromExports = explainText(explainModel({ ...base, kind: 'combine', rows: [{ intent: 'i-1', person: 'ana', scope: 'poc', level: null, cocomo: null }], claude: { origin: 'export', asOf: '2026-06-01, 2026-12-30', source: 's', creditCost: 0.02, asOfMixed: true } }));
  assert.match(fromExports, /prices are those each export was made with/);
  assert.match(fromExports, /carry different price table dates/);
});
const stageRow = (over = {}) => ({
  intent: 'i-1',
  scope: 'poc',
  level: 'medium',
  stage: 'code-generation',
  manual: 44.8,
  actual: 6,
  multiplier: 1.5,
  clamped: false,
  cocomo: 12.5,
  noRate: false,
  ...over,
});
const reportRow = (over = {}) => ({ intent: 'i-1', scope: 'poc', level: 'medium', stagePoints: 6, idPoints: 20, lines: 1200, cocomo: 50, noRate: 0, ...over });
const reportModel = (over = {}) =>
  explainModel({
    kind: 'report',
    hoursSource: { kind: 'built-in', builtInHours: true },
    limits: DEFAULT_LIMITS,
    cocomo: DEFAULT_COCOMO,
    adjustments: 'none',
    rows: [reportRow()],
    stageRows: [stageRow()],
    ...over,
  });
const combineModel = (over = {}) =>
  explainModel({
    kind: 'combine',
    hoursSource: { kind: 'built-in', builtInHours: true },
    adjustments: 'file',
    rows: [{ intent: 'i-1', person: 'ana', scope: 'poc', level: 'small', cocomo: 12.5 }],
    stageRows: [stageRow({ person: 'ana', level: 'small' })],
    ...over,
  });

test('FR2/FR3: the text starts with an empty line and the title, and holds every figure with its formula', () => {
  const t = explainText(reportModel());
  assert.ok(t.startsWith(`\n${TITLE}:\n`));
  assert.match(t, /- manual hours: The hours the stage would take done by hand/);
  assert.match(t, /marked no rate/);
  assert.match(t, /complexity level: Small, medium or large.*\(not the 3 bootstrap stages\) \+ requirement IDs/s);
  assert.equal(BOOTSTRAP_STAGES.length, 3);
  assert.match(t, /no complexity: the intent has no requirements traceability/);
  assert.match(t, /- actual hours: The time the stage ran/);
  assert.match(t, /Formula: saved hours = manual hours - actual hours\./);
  assert.match(t, /adjusted manual hours: manual hours times the stage's multiplier, which is 1 .*--no-llm-adjust/s);
  assert.match(t, /limited to 0\.25 to 4\.0; a \* marks a limited one/);
  assert.match(t, /Formula: adjusted saved hours = adjusted manual hours - actual hours\./);
  assert.match(t, /PM = A x KLOC\^B x EM, then COCOMO hours = PM x hours per person-month/);
  assert.match(t, /once per intent from the lines written.*shared over its stages by their lines/s);
  assert.match(t, /a reference only, not part of any saved hours or the headline/);
  assert.match(t, /rough below about 2,000 lines/);
  assert.match(t, /- n\/a: the stage \(or intent\) has no lines written/);
  assert.match(t, /- \*: the multiplier was limited to the range 0\.25 to 4\.0\./);
});

test('FR2.8: the combine lines appear only for combine', () => {
  const c = explainText(combineModel());
  assert.match(c, /manual hours are recomputed from the hours table in effect for this run, using each export's scope and complexity level/);
  assert.match(c, /COCOMO hours and the multipliers are taken from the exports as their authors computed them/);
  assert.match(c, /- n\/a: the export has no figure/);
  const r = explainText(reportModel());
  assert.doesNotMatch(r, /recomputed from the hours table/);
  assert.doesNotMatch(r, /as their authors computed/);
});

test('FR3.1/FR3.3/FR5.2: the three hours sources are named by kind, and the --rates-file path is never printed', () => {
  const built = explainText(reportModel());
  assert.match(built, /Hours table: the built-in table \(small is half and large is double the medium hours\)\./);
  assert.match(built, /Scope poc, from the built-in table\./);
  const project = explainText(reportModel({ hoursSource: { kind: 'project', builtInHours: false } }));
  assert.match(project, /Hours table: aidlc\/stage-credits-rates\.json\. To change it/);
  assert.match(project, /Scope poc, from aidlc\/stage-credits-rates\.json\./);
  assert.doesNotMatch(project, /small is half/);
  const flag = explainText(reportModel({ hoursSource: { kind: 'flag', builtInHours: false } }));
  assert.match(flag, /Hours table: the file given with --rates-file\. To change it/);
  assert.match(flag, /Scope poc, from the file given with --rates-file\./);
  const only = explainText(reportModel({ hoursSource: { kind: 'project', builtInHours: true } }));
  assert.match(only, /aidlc\/stage-credits-rates\.json holds only cocomo, assistant or complexity settings, so the built-in table applies/);
  for (const t of [built, flag, explainText(combineModel({ hoursSource: { kind: 'flag', builtInHours: false } }))]) {
    // the only .json names are the fixed project file name and the example file name text
    assert.doesNotMatch(t, /[A-Za-z]:\\|\/Users|\/tmp|secret/);
  }
});

test('FR4/FR3.2/FR3.4: the limits and the COCOMO settings follow the settings given, each with how to change it', () => {
  const nominal = explainText(reportModel());
  assert.match(nominal, /Complexity limits: small up to 20 points, medium up to 45, large above\. To change them, add a "complexity" entry/);
  assert.match(nominal, /COCOMO: A 2\.94, exponent B 1\.0997 \(scale-factor sum 18\.97\), effort multipliers product 1\.00, 152/);
  assert.match(nominal, /All scale factors and effort multipliers are nominal\. To change it, add or edit the "cocomo" entry/);
  const { settings } = parseCocomo({ a: 3.5, hours_per_person_month: 160, scale: { PREC: 'low' }, multipliers: { RELY: 'high', SCED: 'very_low' } }, 'x');
  const odd = explainText(reportModel({ limits: { small_max: 5, medium_max: 9 }, cocomo: settings }));
  assert.match(odd, /small up to 5 points, medium up to 9, large above/);
  assert.match(odd, /COCOMO: A 3\.5, .* 160 hours per person-month/s);
  assert.match(odd, /Not nominal: PREC low, RELY high, SCED very low\. All others are nominal\./);
  assert.doesNotMatch(odd, /All scale factors and effort multipliers are nominal/);
  assert.doesNotMatch(explainText(combineModel()), /COCOMO: A|Complexity limits/);
});

test('FR4/FR3.5: the three adjustments states, each says how to change it', () => {
  assert.match(explainText(reportModel({ adjustments: 'file' })), /Adjustments: multipliers from an adjustments file\. To change them, run adjust/);
  assert.match(explainText(reportModel({ adjustments: 'off' })), /Adjustments: off \(--no-llm-adjust\), every multiplier is 1\. To turn them on/);
  assert.match(explainText(reportModel({ adjustments: 'none' })), /Adjustments: none, every multiplier is 1\. To add them, run adjust/);
});

test('FR7/FR5.4: the per-intent line has the scope, the points split, level, lines, COCOMO hours and the no-rate count', () => {
  const t = explainText(
    reportModel({
      rows: [
        reportRow({ intent: 'a', cocomo: 1234.5678, lines: 1200.4, noRate: 2 }),
        reportRow({ intent: 'b', level: null, idPoints: null, stagePoints: 3, lines: null, cocomo: null }),
        reportRow({ intent: 'c', stagePoints: 1, idPoints: 1, level: 'small', noRate: 1 }),
      ],
    }),
  );
  assert.match(t, /^- a: scope poc, 26 points = 6 stages \+ 20 requirement IDs, medium; lines: 1200; COCOMO hours: 1234\.57; 2 stages without a rate$/m);
  assert.match(t, /^- b: scope poc, no complexity; lines: none; COCOMO hours: n\/a$/m);
  assert.match(t, /^- c: scope poc, 2 points = 1 stage \+ 1 requirement ID, small; lines: 1200; COCOMO hours: 50\.00; 1 stage without a rate$/m);
});

test('FR7: the combine rows have the scope, the level and the COCOMO total', () => {
  const t = explainText(
    combineModel({
      rows: [
        { intent: 'i-1', person: 'ana', scope: 'poc', level: 'small', cocomo: 12.5 },
        { intent: 'i-1', person: 'bob', scope: 'express', level: null, cocomo: null },
      ],
    }),
  );
  assert.match(t, /^Inputs per intent and person:$/m);
  assert.match(t, /^- i-1 \/ ana: scope poc, small, COCOMO hours 12\.50$/m);
  assert.match(t, /^- i-1 \/ bob: scope express, no complexity, COCOMO hours n\/a$/m);
  assert.doesNotMatch(t.split('Inputs per intent and person:')[1], /points|lines:/);
});

test('NFR1/NFR4: the page section has an h2, five h3, tables with a caption and scoped headers, and escapes every name', () => {
  const bad = '<b>"x"&\'</b>';
  const h = explainHtml(reportModel({ rows: [reportRow({ intent: bad })] }));
  assert.ok(h.startsWith(`<h2>${TITLE}</h2>`));
  assert.match(h, /<caption>Inputs per intent<\/caption>/);
  assert.match(h, /<th scope="col"[^>]*>points<\/th>/);
  assert.match(h, /<th scope="col"[^>]*>scope<\/th>/);
  assert.match(h, /<th scope="row">&lt;b&gt;&quot;x&quot;&amp;&#39;&lt;\/b&gt;<\/th>/);
  assert.doesNotMatch(h, /<b>/);
  assert.doesNotMatch(h, /<script/);
  assert.match(h, /<ul>[\s\S]*<li><strong>manual hours<\/strong>: /);
  assert.equal((h.match(/<h3>/g) ?? []).length, 5);
  const c = explainHtml(combineModel({ rows: [{ intent: 'i', person: bad, scope: 'poc', level: null, cocomo: null }] }));
  assert.match(c, /<caption>Inputs per intent and person<\/caption>/);
  assert.match(c, /<th scope="col"[^>]*>scope<\/th>/);
  assert.match(c, /&lt;b&gt;/);
  assert.doesNotMatch(c, /<b>/);
});

test('NFR2/NFR3: the same model gives the same bytes; every line is at most 100 characters', () => {
  const rows = [reportRow({ intent: 'i-1' }), reportRow({ intent: 'i-22', scope: 'express' }), reportRow({ intent: 'i-333', level: null, idPoints: null, lines: null, cocomo: null })];
  const text = rawText(reportModel({ rows }));
  assert.equal(text, rawText(reportModel({ rows })));
  assert.equal(explainHtml(reportModel({ rows })), explainHtml(reportModel({ rows })));
  for (const l of text.split('\n').slice(1)) assert.ok(l.length <= 100, l);
  for (const l of rawText(combineModel()).split('\n').slice(1)) assert.ok(l.length <= 100, l);
});

test('NFR4: the five headings come in this order, in the text and on the page', () => {
  for (const [text, html, inputs] of [
    [rawText(reportModel()), explainHtml(reportModel()), H.inputs],
    [rawText(combineModel()), explainHtml(combineModel()), H.inputsCombine],
  ]) {
    const order = [H.figures, H.settings, H.table, H.change, inputs];
    const at = (s, h) => s.indexOf(h);
    for (let i = 1; i < order.length; i++) {
      assert.ok(at(text, `\n${order[i - 1]}:`) >= 0 && at(text, `\n${order[i - 1]}:`) < at(text, `\n${order[i]}:`), `text ${order[i]}`);
      assert.ok(at(html, `<h3>${order[i - 1]}</h3>`) >= 0 && at(html, `<h3>${order[i - 1]}</h3>`) < at(html, `<h3>${order[i]}</h3>`), `html ${order[i]}`);
    }
  }
});

// ---- the regressions of the bugfix scope: FR1, FR3, FR5, FR6, FR8 ----
const defOf = (text, name) => {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l.startsWith(`- ${name}: `));
  assert.ok(start >= 0, name);
  const out = [lines[start].slice(`- ${name}: `.length)];
  for (let i = start + 1; i < lines.length && /^ {2}[^ ]/.test(lines[i]) && !/^ {2}(Formula|Example):/.test(lines[i]); i++) out.push(lines[i].trim());
  return out.join(' ');
};

test('FR3 regression: each figure has a sentence of at most 30 words, a formula and an example with the real numbers', () => {
  const text = rawText(reportModel());
  for (const name of ['manual hours', 'actual hours', 'saved hours', 'adjusted manual hours', 'adjusted saved hours', 'COCOMO hours', 'complexity level']) {
    const sentence = defOf(text, name);
    assert.ok(sentence.split(/\s+/).length <= 30, `${name}: ${sentence}`);
    assert.ok(text.includes(`- ${name}: `));
  }
  const t = flat(text);
  assert.match(t, /Worked example: i-1, stage code-generation \(scope poc, level medium\)\./);
  assert.match(t, /Example: the hours table gives 44\.80 hours, so manual hours = 44\.80 hours\./);
  assert.match(t, /Example: the stage ran 6\.00 hours without waiting, so actual hours = 6\.00 hours\./);
  assert.match(t, /Example: 44\.80 - 6\.00 = 38\.80 hours\./);
  assert.match(t, /Example: 44\.80 x 1\.50 = 67\.20 hours\./);
  assert.match(t, /Example: 67\.20 - 6\.00 = 61\.20 hours\./);
  assert.match(t, /Example: COCOMO hours for this stage = 12\.50 hours\./);
  assert.match(t, /Example: i-1 has 26 points = 6 stages \+ 20 requirement IDs, so its level is medium\./);
  // the explanation of the marks
  assert.match(t, /- no rate: /);
  assert.match(t, /- no complexity: /);
  assert.match(t, /- \*: the multiplier was limited/);
  assert.match(t, /- n\/a: /);
  // a limited multiplier is named in the example
  assert.match(explainText(reportModel({ stageRows: [stageRow({ clamped: true })] })), /\(the multiplier was limited, shown with a \*\)/);
});

test('FR3 regression: the example is the first stage with manual hours above 0 and an actual time', () => {
  const rows = [
    stageRow({ stage: 'workspace-scaffold', manual: 0, actual: 0.5 }),
    stageRow({ stage: 'intent-capture', manual: 2, actual: 0 }),
    stageRow({ stage: 'feasibility', manual: 4, actual: 1, multiplier: 1 }),
    stageRow({ stage: 'code-generation' }),
  ];
  const t = explainText(reportModel({ stageRows: rows }));
  assert.match(t, /Worked example: i-1, stage feasibility \(/);
  assert.match(t, /Example: 4\.00 - 1\.00 = 3\.00 hours\./);
  const none = explainText(reportModel({ stageRows: [stageRow({ manual: 0 }), stageRow({ actual: 0 })] }));
  assert.match(none, /No worked example: no stage has manual hours and an actual time yet\./);
  assert.doesNotMatch(none, /Example:/);
  const c = explainText(combineModel({ stageRows: [stageRow({ person: 'ana', stage: 'state-init', manual: 0 }), stageRow({ person: 'ana', stage: 'user-stories', manual: 3, actual: 1 })] }));
  assert.match(c, /Worked example: i-1 \/ ana, stage user-stories \(/);
  assert.match(c, /Example: the export of ana for i-1 says medium\./);
});

test('FR5 regression: the hours table of each scope in the run, used levels marked, source in the caption', () => {
  const text = rawText(
    reportModel({
      rows: [reportRow({ intent: 'a', scope: 'poc', level: 'small' }), reportRow({ intent: 'b', scope: 'express', level: null }), reportRow({ intent: 'c', scope: 'poc', level: 'large' })],
    }),
  );
  const part = text.split(`\n${H.table}:\n`)[1].split(`\n${H.change}:\n`)[0];
  assert.match(part, /^Scope poc, from the built-in table\.$/m);
  assert.match(part, /^Scope express, from the built-in table\.$/m);
  assert.equal(part.match(/^Scope /gm).length, 2);
  assert.match(part, /Used by: a \(small\), c \(large\)\./);
  assert.match(part, /Used by: b \(no complexity\)\./);
  const poc = part.slice(part.indexOf('Scope poc'), part.indexOf('Scope express'));
  assert.match(poc, /^ {2}stage +small \(used\) +medium +large \(used\)$/m);
  const express = part.slice(part.indexOf('Scope express'));
  assert.match(express, /^ {2}stage +small +medium \(used\) +large$/m);
  // rows in STAGES order, hours with 2 decimals, the zero stages in one line
  const rows = poc.split('\n').filter((l) => /^ {2}[a-z-]+ +\d/.test(l)).map((l) => l.trim().split(/\s+/)[0]);
  assert.deepEqual(rows, STAGES.filter((s) => !['workspace-scaffold', 'workspace-detection', 'state-init'].includes(s)));
  assert.match(poc, /^ {2}code-generation +22\.40 +44\.80 +89\.60$/m);
  assert.match(part, /Stages with 0 hours at every level \(not listed above\): workspace-scaffold, workspace-detection,\n {4}state-init\./);
  // the page: caption names the scope and source, scoped headers, right-aligned numbers
  const html = explainHtml(reportModel());
  assert.match(html, /<caption>Scope poc, from the built-in table\.<\/caption>/);
  assert.match(html, /<th scope="col" class="num">medium \(used\)<\/th>/);
  assert.match(html, /<th scope="row">code-generation<\/th>\s*<td class="num">22\.40<\/td>\s*<td class="num">44\.80<\/td>\s*<td class="num">89\.60<\/td>/);
});

test('FR5 regression: a 40-character scope name is never cut and every line stays within 100 characters', () => {
  const scope = 'a-scope-name-of-exactly-forty-characters';
  assert.equal(scope.length, 40);
  const parsed = parseRates(JSON.stringify({ [scope]: { default: 3, stages: { 'code-generation': 20 } }, default: { default: 1 } }), 'x.json');
  assert.ok(!parsed.error);
  const long = `${'i'.repeat(95)}-long-intent`;
  const rows = [reportRow({ intent: long, scope }), reportRow({ intent: 'other', scope: 'no-entry-scope-with-a-long-name-here' })];
  const text = rawText(reportModel({ rates: parsed.rates, rows, hoursSource: { kind: 'flag', builtInHours: false } }));
  assert.ok(flat(text).includes(`Scope ${scope}, from the file given with --rates-file.`));
  assert.ok(flat(text).includes(`Scope no-entry-scope-with-a-long-name-here has no entry, so the default scope applies.`));
  // only a name longer than the line may overflow; it is kept whole and stands alone on its line
  const over = text.split('\n').filter((l) => l.length > 100);
  assert.ok(over.length > 0);
  for (const l of over) assert.match(l, new RegExp(`^[ -]*${long.replace(/[-]/g, '\\-')}[:,]?$`), l.slice(0, 40));
  assert.ok(text.includes(long));
  // table rows hold only the stage name and numbers, so they fit
  for (const l of text.split('\n').filter((x) => /^ {2}[a-z-]+ +[\d.]+/.test(x))) assert.ok(l.length <= 100, l);
  // the scope with a "default" figure only: stages come from the default and are marked
  assert.match(text, /^ {2}intent-capture +3\.00\^ +3\.00\^ +3\.00\^$/m);
  assert.match(text, /^ {2}code-generation +20\.00 +20\.00 +20\.00$/m);
  assert.match(text, /\^ the figure comes from a default/);
});

test('FR5: an intent with no scope uses default and the table says so; an all-zero scope lists no rows', () => {
  const t = rawText(reportModel({ rows: [reportRow({ intent: 'a', scope: 'default', scopeSet: false })] }));
  assert.match(t, /^Scope default, from the built-in table\.$/m);
  assert.match(t, /Used by: a \(medium; no scope set, so default\)\./);
  const zero = parseRates(JSON.stringify({ z: { default: 0 }, default: { default: 0 } }), 'z.json');
  const z = rawText(reportModel({ rates: zero.rates, rows: [reportRow({ scope: 'z' })] }));
  assert.match(z, /Every stage has 0 hours in this scope\./);
  assert.match(z, /Stages with 0 hours at every level: workspace-scaffold,/);
  assert.doesNotMatch(z, /^ {2}stage +small/m);
});

test('FR6 regression: the steps to change the table, the example is a valid rates file', () => {
  const t = flat(rawText(reportModel()));
  const steps = t.split(`\n${H.change}:\n`)[1].split(`\n${H.inputs}:\n`)[0];
  assert.match(steps, /^1\. Create or edit aidlc\/stage-credits-rates\.json in the project folder/m);
  assert.match(steps, /--rates-file <path> to report, export, combine, dashboard, adjust or calibrate\. It replaces the project file/);
  assert.match(steps, /the file replaces the built-in table completely; nothing is merged/);
  assert.match(steps, /falls back to that scope's "default" hours, then to the default scope/);
  assert.match(steps, /every number must be zero or more\. A bad file is refused, and the message names the file, the scope and the stage/);
  assert.match(steps, /To start, copy the rows of the table in this block/);
  assert.match(steps, /To see the effect, run the same command again and read manual hours and the table in this block/);
  assert.match(steps, /calibrate --yes changes only the COCOMO factors \(cocomo\.factors\); it never changes the hours table/);
  const counts = builtInCounts();
  assert.equal(counts.stages, STAGES.length);
  assert.match(steps, new RegExp(`The built-in table has ${counts.stages} stages in ${counts.scopes.length} scopes \\(${counts.scopes.join(', ')}\\)\\.`));
  // the JSON example is in the text as given and is accepted by parseRates
  for (const line of RATES_EXAMPLE) assert.ok(rawText(reportModel()).includes(`    ${line}`), line);
  const parsed = parseRates(RATES_EXAMPLE.join('\n'), 'example');
  assert.ok(!parsed.error, parsed.error);
  assert.ok(parsed.rates.default && parsed.rates.bugfix);
  assert.equal(parsed.rates.bugfix.levels.large.stages['code-generation'], 24);
  assert.deepEqual(parsed.limits, { small_max: 20, medium_max: 45 });
  assert.match(explainHtml(reportModel()), /<ol>[\s\S]*<pre><code>\{\n/);
});

test('FR6: the combine block says the table comes from the machine running combine and exports hold no manual hours', () => {
  const c = flat(rawText(combineModel()));
  assert.match(c, /computed from the rates in effect on the machine running combine\. An export holds no manual hours, so it may differ from the table its author saw\./);
  assert.doesNotMatch(flat(rawText(reportModel())), /machine running combine/);
});

test('NFR1: hostile scope and intent names are escaped in the page; stage names are the fixed list', () => {
  const bad = '<script>alert(1)</script>';
  const parsed = parseRates(JSON.stringify({ [bad]: { default: 2 }, default: { default: 1 } }), 'x.json');
  const h = explainHtml(reportModel({ rates: parsed.rates, rows: [reportRow({ intent: bad, scope: bad })] }));
  assert.doesNotMatch(h, /<script/);
  assert.match(h, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  const c = explainHtml(combineModel({ rates: parsed.rates, rows: [{ intent: bad, person: bad, scope: bad, level: null, cocomo: null }] }));
  assert.doesNotMatch(c, /<script/);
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

test('FR3/FR7: report text is the old output then the block; its figures agree with the table', () => {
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
    assert.match(flat(block), new RegExp(`^- i-1: scope default, 4 points = 2 stages \\+ 2 requirement IDs, small; lines: 120; COCOMO hours: ${fig.replace('.', '\\.')}$`, 'm'));
    assert.match(table, /i-1 \(small\)/);
    assert.match(block, /Hours table: the built-in table/);
    assert.match(block, /Adjustments: none/);
    // the intent has no scope in intents.json: the table is that of default and says so
    assert.match(block, /^Scope default, from the built-in table\.$/m);
    assert.match(flat(block), /Used by: i-1 \(small; no scope set, so default\)\./);
    assert.equal(r.stdout, report(f).stdout);
  } finally {
    f.cleanup();
  }
});

test('FR7: an intent without traceability shows no complexity; one without writes shows none and n/a', () => {
  const f = fixture();
  try {
    const r = report(f);
    assert.match(r.stdout, /^- i-1: scope default, no complexity; lines: none; COCOMO hours: n\/a$/m);
    assert.match(r.stdout, /i-1 \(no complexity\)/);
  } finally {
    f.cleanup();
  }
});

test('FR3.1/FR3.5: report names the rates file kind and the adjustments state, without a --rates-file path', () => {
  const f = fixture();
  try {
    put(join(f.root, 'aidlc', 'stage-credits-rates.json'), JSON.stringify({ cocomo: { a: 5.88 } }));
    const only = flat(report(f).stdout);
    assert.match(only, /aidlc\/stage-credits-rates\.json holds only cocomo, assistant or complexity settings, so the built-in table applies/);
    assert.match(only, /COCOMO: A 5\.88/);
    put(join(f.root, 'rates-x.json'), JSON.stringify({ poc: { default: 2 }, default: { default: 1 } }));
    const flag = report(f, { ratesFile: 'rates-x.json', noAdjust: true }).stdout;
    assert.match(flag, /Hours table: the file given with --rates-file\./);
    assert.match(flag, /Adjustments: off \(--no-llm-adjust\)/);
    assert.doesNotMatch(flag.split(BLOCK)[1], /rates-x/);
    put(join(f.root, 'aidlc', 'stage-credits-adjustments.json'), JSON.stringify({ format_version: 1, intents: { 'i-1': { alpha: { multiplier: 2 } } } }));
    assert.match(report(f, { ratesFile: 'rates-x.json' }).stdout, /Adjustments: multipliers from an adjustments file\./);
  } finally {
    f.cleanup();
  }
});

test('FR8: the report page ends with the section after the charts and before the notes', () => {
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
    assert.match(page, /<caption>Scope default, from the built-in table\.<\/caption>/);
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

test('FR8/FR7: combine ends with the block, one row per intent and person, and the page has the section', () => {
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
    assert.match(block, /^- i-1 \/ ana: scope poc, small, COCOMO hours 12\.50$/m);
    assert.match(block, /^- i-1 \/ bob: scope express, no complexity, COCOMO hours n\/a$/m);
    assert.doesNotMatch(block, /cy/);
    assert.match(block, /recomputed from the hours table in effect for this run/);
    assert.match(raw, /^Scope poc, from the built-in table\.$/m);
    assert.match(raw, /^Scope express, from the built-in table\.$/m);
    assert.match(block, /machine running combine/);
    assert.doesNotMatch(block, /COCOMO: A/);
    const page = readFileSync(join(t.base, 'c.html'), 'utf8');
    const at = page.indexOf(`<h2>${TITLE}</h2>`);
    assert.ok(at > page.indexOf('<h2>Estimated hours</h2>'));
    assert.ok(at < page.indexOf('<p>1 file left out of the hours figures'));
    assert.match(page, /<caption>Inputs per intent and person<\/caption>/);
    assert.match(page, /<caption>Scope poc, from the built-in table\.<\/caption>/);
    assert.equal(r.stdout, runCombine({ startDir: t.base, files: ['a.json', 'b.json', 'old.json'] }).stdout);
  } finally {
    t.cleanup();
  }
});

test('FR8: combine with only v1 exports prints "not available" and no block, in text and page', () => {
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

test('FR5.2/NFR1: combine escapes a person name on the page; --rates-file and --no-llm-adjust are named without a path', () => {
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

test('FR8: export keeps its one-line summary and its file has no block', () => {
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
    assert.equal(JSON.parse(file).format_version, 6);
    const csv = runExport({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'o.csv', person: 'ana', now: Date.parse('2026-01-01T12:00:00Z'), toolVersion: '1.10.0' });
    assert.doesNotMatch(readFileSync(join(f.root, 'o.csv'), 'utf8'), /How the hours/);
    assert.doesNotMatch(csv.stdout, /How the hours/);
  } finally {
    f.cleanup();
  }
});

test('FR8: the dashboard page carries the block in explanationHtml, with the hours table and the steps', () => {
  const f = fixture();
  try {
    withWrites(f);
    const r = runDashboard({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'd.html', toolVersion: '1.14.0' });
    assert.equal(r.exitCode, 0, r.stderr);
    const page = readFileSync(join(f.root, 'd.html'), 'utf8');
    const data = JSON.parse(/<script id="dashboard-data" type="application\/json">(.*?)<\/script>/s.exec(page)[1]);
    const html = data.explanationHtml;
    assert.ok(html.startsWith(`<h2>${TITLE}</h2>`));
    for (const h of [H.figures, H.settings, H.table, H.change, H.inputs]) assert.ok(html.includes(`<h3>${h}</h3>`), h);
    assert.match(html, /<caption>Scope default, from the built-in table\.<\/caption>/);
    assert.match(html, /<ol>/);
    // the same section as the report page
    const rep = report(f, { html: 'p.html' });
    assert.equal(rep.exitCode, 0);
    assert.ok(readFileSync(join(f.root, 'p.html'), 'utf8').includes(html));
  } finally {
    f.cleanup();
  }
});

// A visible-text scan: no script or style, no tag, so only words, hover titles and numbers are left.
const visible = (page) => page.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]*>/g, ' ');

test('FR1 regression: no output shows an h unit or an adj label; the export keeps elapsed_hours and cocomo_hours', () => {
  const f = fixture();
  try {
    withWrites(f);
    traceability(f, 2);
    const rep = report(f, { html: 'r.html' });
    const cal = runCalibrate({ startDir: f.root, sessionsRoot: f.sessionsRoot });
    assert.equal(cal.exitCode, 0, cal.stderr);
    assert.match(cal.stdout, /^Calibration of COCOMO hours to manual hours \(lines counted /);
    assert.match(cal.stdout, /manual hours +COCOMO hours +factor +lines per hour/);
    runExport({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'a.json', person: 'ana', now: Date.parse('2026-01-01T12:00:00Z'), toolVersion: '1.14.0' });
    put(join(f.root, 'b.json'), exportFile('bob', 'i-1', { complexity: 'small' }));
    const comb = runCombine({ startDir: f.root, files: ['a.json', 'b.json'], html: 'c.html' });
    const dash = runDashboard({ startDir: f.root, sessionsRoot: f.sessionsRoot, file: 'd.html', toolVersion: '1.14.0' });
    assert.equal(dash.exitCode, 0, dash.stderr);
    const dashData = JSON.parse(/<script id="dashboard-data" type="application\/json">(.*?)<\/script>/s.exec(readFileSync(join(f.root, 'd.html'), 'utf8'))[1]);
    const surfaces = {
      'report text': rep.stdout,
      'report page': visible(readFileSync(join(f.root, 'r.html'), 'utf8')),
      'calibrate text': cal.stdout,
      'combine text': comb.stdout,
      'combine page': visible(readFileSync(join(f.root, 'c.html'), 'utf8')),
      'dashboard block': visible(dashData.explanationHtml) + dashData.headline,
    };
    for (const [name, text] of Object.entries(surfaces)) {
      assert.doesNotMatch(text, /(^|[^\w.-])h([^\w-]|$)/m, `${name}: a bare h`);
      assert.doesNotMatch(text, /\badj /i, `${name}: adj label`);
      assert.doesNotMatch(text, /\bcocomo h\b|\blines\/h\b/i, `${name}: old COCOMO label`);
    }
    // the file format keeps its field names
    const exp = JSON.parse(readFileSync(join(f.root, 'a.json'), 'utf8'));
    assert.ok(exp.stages.every((s) => 'elapsed_hours' in s && 'cocomo_hours' in s));
  } finally {
    f.cleanup();
  }
});

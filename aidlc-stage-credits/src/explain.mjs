// The explanation block "How the hours are worked out", added at the end of the `report` and `combine`
// output (text and HTML page) and to the dashboard. Pure: no file access, no clock, no paths. The
// wording is fixed text; the figures, the settings, the hours table in effect and the per-intent inputs
// come in through the model, which `actions.mjs` builds from what the run already worked out.
import { MULTIPLIER_MAX, MULTIPLIER_MIN, PROJECT_ADJUST_FILE } from './adjust.mjs';
import { EFFORT_MULTIPLIERS, RATINGS, SCALE_FACTORS } from './cocomo.mjs';
import { BOOTSTRAP_STAGES } from './complexity.mjs';
import { escapeHtml, renderTable } from './html.mjs';
import { LABELS, hoursText } from './labels.mjs';
import { BUILT_IN_RATES, DEFAULT_SCOPE, PROJECT_RATES_FILE, builtInCounts, hoursTable } from './rates.mjs';
import { BUILT_IN_PRICES } from './prices.mjs';

/** The heading of the block (text, with a colon) and of the page section (without it). */
export const EXPLAIN_TITLE = 'How the hours are worked out';

/** The five headings of the block, in order. The last one is `INPUTS_COMBINE` in a combined report. */
export const EXPLAIN_HEADINGS = Object.freeze({
  figures: 'What each figure means',
  settings: 'Settings in effect',
  table: 'The hours table in effect',
  change: 'How to change the hours table',
  inputs: 'Inputs per intent',
  inputsCombine: 'Inputs per intent and person',
  claude: 'About the Claude Code figures',
});

const WIDTH = 100;
const h2 = (n) => n.toFixed(2);
const whole = (n) => String(Math.round(n));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const scopeOf = (r) => (typeof r.scope === 'string' && r.scope !== '' ? r.scope : DEFAULT_SCOPE);
const levelText = (level) => level ?? 'no complexity';
const cocomoText = (v) => (typeof v === 'number' ? h2(v) : 'n/a');

/** The first stage, in the order of the rows, with manual hours above 0 and an actual time above 0 (D1). */
export function workedExample(stageRows) {
  return (stageRows ?? []).find((r) => r.manual > 0 && r.actual > 0 && !r.noRate) ?? null;
}

/**
 * Build the plain model the renderers read.
 * @param {{kind:'report'|'combine', hoursSource:{kind:'built-in'|'project'|'flag', builtInHours?:boolean},
 *          limits?:{small_max:number, medium_max:number}, cocomo?:object,
 *          adjustments:'file'|'off'|'none', rows:object[], rates?:object, stageRows?:object[]}} input
 *   Report rows: `{intent, scope, scopeSet?, level|null, stagePoints, idPoints|null, lines|null, cocomo|null, noRate}`.
 *   Combine rows: `{intent, person, scope, level|null, cocomo|null}`.
 *   `rates` is the hours table in effect; `stageRows` are the per-stage hours rows the example is taken from.
 */
export function explainModel({ kind, hoursSource, limits, cocomo, adjustments, rows, calibrated, rates = BUILT_IN_RATES, stageRows = [], claude = null }) {
  const scopes = [];
  for (const r of rows) if (!scopes.includes(scopeOf(r))) scopes.push(scopeOf(r));
  const tables = scopes.map((scope) => {
    const users = rows
      .filter((r) => scopeOf(r) === scope)
      .map((r) => ({ intent: r.intent, ...(r.person === undefined ? {} : { person: r.person }), level: r.level ?? null, implicit: r.scopeSet === false }));
    return { ...hoursTable(rates, scope), users };
  });
  return {
    kind,
    hoursSource: { kind: hoursSource.kind, builtInHours: Boolean(hoursSource.builtInHours) },
    limits: limits ? { ...limits } : null,
    cocomo: kind === 'report' && cocomo ? cocomo : null,
    calibrated: kind === 'combine' && Boolean(calibrated),
    adjustments,
    rows: rows.map((r) => ({ ...r })),
    tables,
    example: workedExample(stageRows),
    claude: claude ? { ...claude } : null,
  };
}

// ---- About the Claude Code figures (shown only when Claude Code data exists, BR5.3) ----

/**
 * The part on Claude Code figures: where the tokens come from, how a record is priced, the price table
 * in effect with its as-of date, how to change it, and what no price, partial and n/a mean.
 * `model.claude` is `{origin:'built-in'|'rates file'|'built-in and rates file', asOf, source, creditCost, asOfMixed?}`.
 */
function claudeItems(model) {
  const c = model.claude;
  const table =
    c.origin === 'export'
      ? `The prices are those each export was made with (price table: ${c.source}, as of ${c.asOf}).`
      : c.origin === 'built-in'
      ? `The price table in effect is the built-in table (${c.source}), as of ${c.asOf}.`
      : c.origin === 'rates file'
        ? `The price table in effect is the "prices" entry of the rates file, over the built-in table (${c.source}) as of ${c.asOf}.`
        : `The price table in effect is the built-in table (${c.source}), as of ${c.asOf}, with entries replaced by the rates file.`;
  return [
    `${LABELS.claudeTokens}: counted from the session files Claude Code keeps on this machine for this project, one record per assistant message. A message written more than once while it streamed counts once, with its highest output count. The figure leaves out the cache reads (context that Claude Code re-reads from the prompt cache on every turn, usually most of all tokens); they are shown beside it and are included in the dollars.`,
    `${LABELS.claudeDollars}: each token kind (input, output, cache write for 5 minutes, cache write for 1 hour, cache read) times the price per million tokens of the record's model, found by the longest matching model prefix. Sums are exact; cents are rounded once, when shown. A dollar figure is an estimate, not a bill.`,
    table + (c.asOfMixed ? ' The exports being combined carry different price table dates.' : ''),
    ...(c.history ? ['History: the Claude Code usage of this project is also kept in aidlc/stage-credits-claude-history.json (counts, times and model names only), so the figures survive when Claude Code removes its own old session files. Records that only the history still has are counted with the rest. Run with --no-history to leave the file out.'] : []),
    'To change a price, add a "prices" entry to the rates file: {"<model prefix>": {"input": 3, "output": 15, "cache_write_5m": 3.75, "cache_write_1h": 6, "cache_read": 0.3}}, in US dollars per million tokens, at most 6 decimals. It replaces the built-in entry with the same prefix and leaves the others.',
    `${LABELS.noPrice}: a model that matches no prefix keeps its tokens and shows no dollars; it is counted, never counted as free, and the figures that leave it out are labelled ${LABELS.partial} with the number of records. ${LABELS.partial} also marks a record with a token count that was missing; its other counts still count.`,
    'n/a: the tool has no record in that stage. A 0 is shown only when records exist and add up to 0. Hours never use tokens, dollars or credits.',
    c.kiro === false
      ? `${LABELS.totalDollars}: the ${LABELS.claudeDollars} figure; it is the whole estimated cost of this project.`
      : `${LABELS.totalDollars}: Kiro credits times the credit cost (${c.creditCost} per credit; set money.credit_cost in the rates file to change it) plus ${LABELS.claudeDollars}.`,
  ];
}

const PRICE_CAPTION = 'Claude price table in effect (US dollars per million tokens; the longest model prefix that the model name starts with wins)';
const PRICE_HEAD = ['model prefix', 'input', 'output', 'cache write 5m', 'cache write 1h', 'cache read', 'from'];

/** The rows of the price table in effect, sorted by prefix; `from` says whether a rates file entry replaced or added it. */
function priceRows(model) {
  const table = model.claude?.prices;
  if (!table) return [];
  return Object.keys(table)
    .sort()
    .map((prefix) => {
      const p = table[prefix];
      return [prefix, String(p.input), String(p.output), String(p.cache_write_5m), String(p.cache_write_1h), String(p.cache_read), BUILT_IN_PRICES[prefix] === p ? 'built-in' : 'rates file'];
    });
}

function priceTextLines(model) {
  const rows = priceRows(model);
  if (rows.length === 0) return [];
  const all = [PRICE_HEAD, ...rows];
  const w = PRICE_HEAD.map((_, i) => Math.max(...all.map((r) => r[i].length)));
  const line = (r) => `  ${r.map((c, i) => (i === 0 || i === 6 ? c.padEnd(w[i]) : c.padStart(w[i]))).join('  ')}`.trimEnd();
  return [...wrap(PRICE_CAPTION, '', '  '), line(PRICE_HEAD), `  ${w.map((n) => '-'.repeat(n)).join('  ')}`, ...rows.map(line)];
}

function priceTableHtml(model) {
  const rows = priceRows(model);
  if (rows.length === 0) return '';
  return renderTable({ caption: PRICE_CAPTION, head: PRICE_HEAD, rows: rows.map((cells) => ({ cells })), numeric: [false, true, true, true, true, true, false], rowHeaders: 1 });
}

const sourceName = (model) => {
  const { kind, builtInHours } = model.hoursSource;
  if (kind === 'built-in' || builtInHours) return 'the built-in table';
  return kind === 'flag' ? 'the file given with --rates-file' : PROJECT_RATES_FILE;
};

const isCalibrated = (model) => Boolean(model.cocomo?.calibration);

// ---- What each figure means: figures with a sentence, a formula and an example; then the marks ----

function figureItems(model) {
  const combine = model.kind === 'combine';
  const ex = model.example;
  const exampleLine = (text) => (ex ? `Example: ${text}` : null);
  const mult = ex ? (ex.multiplier ?? 1) : 1;
  const pointsRow = ex && !combine ? model.rows.find((r) => r.intent === ex.intent) : null;
  const items = [
    {
      name: LABELS.manual,
      sentence: "The hours the stage would take done by hand, read from the hours table for the intent's scope and complexity level.",
      formula: `Formula: ${LABELS.manual} = the hours table figure for the scope, the complexity level and the stage; a stage with no figure counts 0 and is marked no rate.`,
      example: ex && exampleLine(`the hours table gives ${hoursText(ex.manual)}, so ${LABELS.manual} = ${hoursText(ex.manual)}.`),
    },
    {
      name: LABELS.actual,
      sentence: "The time the stage ran, from the audit log, without the time spent waiting for you to answer or approve" + (combine ? ', as written in the export.' : '.'),
      formula: `Formula: ${LABELS.actual} = the sum of the stage's time windows, in hours, minus the waiting time (a pause of 15 minutes or more before your message, the wait at an approval gate, or 3 hours with no activity).`,
      example: ex && exampleLine(`the stage ran ${hoursText(ex.actual)} without waiting, so ${LABELS.actual} = ${hoursText(ex.actual)}.`),
    },
    {
      name: LABELS.saved,
      sentence: `${LABELS.manual} minus ${LABELS.actual}; an estimate that can be negative.`,
      formula: `Formula: ${LABELS.saved} = ${LABELS.manual} - ${LABELS.actual}.`,
      example: ex && exampleLine(`${h2(ex.manual)} - ${h2(ex.actual)} = ${hoursText(ex.manual - ex.actual)}.`),
    },
    {
      name: LABELS.adjManual,
      sentence: `${LABELS.manual} times the stage's multiplier, which is 1 without an adjustments file or with --no-llm-adjust.`,
      formula: `Formula: ${LABELS.adjManual} = ${LABELS.manual} x multiplier, the multiplier limited to ${MULTIPLIER_MIN} to ${MULTIPLIER_MAX.toFixed(1)}; a * marks a limited one.`,
      example:
        ex &&
        exampleLine(
          `${h2(ex.manual)} x ${h2(mult)} = ${hoursText(ex.manual * mult)}${ex.clamped ? ' (the multiplier was limited, shown with a *)' : ''}.`,
        ),
    },
    {
      name: LABELS.adjSaved,
      sentence: `${LABELS.adjManual} minus ${LABELS.actual}.`,
      formula: `Formula: ${LABELS.adjSaved} = ${LABELS.adjManual} - ${LABELS.actual}.`,
      example: ex && exampleLine(`${h2(ex.manual * mult)} - ${h2(ex.actual)} = ${hoursText(ex.manual * mult - ex.actual)}.`),
    },
    {
      name: LABELS.cocomo,
      sentence: 'A COCOMO II estimate for the lines written to the project during the intent; a reference only, not part of any saved hours or the headline.',
      formula:
        'Formula: PM = A x KLOC^B x EM, then ' +
        `${LABELS.cocomo} = PM x hours per person-month${isCalibrated(model) ? " x the scope's calibration factor" : ''}, ` +
        (combine
          ? 'worked out by the export author and taken from the export.'
          : `worked out once per intent from the lines written (file writes in the ${model.claude ? (model.claude.kiro === false ? 'Claude Code' : 'Kiro and Claude Code') : 'Kiro'} sessions, not aidlc/, .kiro/ or .git/; tests and docs count) and shared over its stages by their lines. It is rough below about 2,000 lines.`),
      example:
        ex &&
        exampleLine(
          typeof ex.cocomo === 'number'
            ? `${LABELS.cocomo} for this stage = ${hoursText(ex.cocomo)}.`
            : `${LABELS.cocomo} = n/a for this stage.`,
        ),
    },
    {
      name: 'complexity level',
      sentence: "Small, medium or large, from the intent's points: its stages with a time window plus its requirement IDs.",
      formula: combine
        ? 'Formula: the level is taken from each export; a version 2 export has none.'
        : `Formula: points = stages with a time window (not the ${BOOTSTRAP_STAGES.length} bootstrap stages) + requirement IDs; ` +
          `small up to ${model.limits?.small_max ?? '20'} points, medium up to ${model.limits?.medium_max ?? '45'}, large above.`,
      example:
        ex &&
        exampleLine(
          combine
            ? `the export of ${ex.person} for ${ex.intent} says ${levelText(ex.level)}.`
            : pointsRow && pointsRow.level !== null
              ? `${pointsRow.intent} has ${whole(pointsRow.stagePoints + pointsRow.idPoints)} points = ${plural(pointsRow.stagePoints, 'stage')} + ${plural(pointsRow.idPoints, 'requirement ID')}, so its level is ${pointsRow.level}.`
              : `${ex.intent} has no complexity, so the unscaled medium hours are used.`,
        ),
    },
  ];
  return items.map((i) => ({ ...i, example: i.example || null }));
}

function exampleContext(model) {
  const ex = model.example;
  if (!ex) return 'No worked example: no stage has manual hours and an actual time yet.';
  const who = model.kind === 'combine' ? `${ex.intent} / ${ex.person}` : ex.intent;
  return `Worked example: ${who}, stage ${ex.stage} (scope ${scopeOf(ex)}, level ${levelText(ex.level)}).`;
}

function markItems(model) {
  return [
    'no rate: the hours table has no figure for the stage, not even a default, so its manual hours count 0.',
    'no complexity: the intent has no requirements traceability, so the unscaled medium hours are used.',
    `*: the multiplier was limited to the range ${MULTIPLIER_MIN} to ${MULTIPLIER_MAX.toFixed(1)}.`,
    `n/a: ${model.kind === 'combine' ? 'the export has no figure.' : 'the stage (or intent) has no lines written, so there is no COCOMO figure.'}`,
  ];
}

function figureNotes(model) {
  if (model.kind !== 'combine') return [];
  const out = [
    `combine: ${LABELS.manual} are recomputed from the hours table in effect for this run, using each export's scope and complexity level. ` +
      `${LABELS.cocomo} and the multipliers are taken from the exports as their authors computed them.`,
  ];
  if (model.calibrated) out.push(`The exported ${LABELS.cocomo} figures may be calibrated differently per person, so they are not always comparable.`);
  return out;
}

// ---- Settings in effect ----

const CHANGE_RATES = 'To change it, see How to change the hours table below.';

function hoursTableItem(model) {
  const { kind, builtInHours } = model.hoursSource;
  const scaling = 'small is half and large is double the medium hours';
  if (kind === 'built-in') return `Hours table: the built-in table (${scaling}). ${CHANGE_RATES}`;
  const name = kind === 'flag' ? 'the file given with --rates-file' : PROJECT_RATES_FILE;
  if (builtInHours) {
    return `Hours table: ${name} holds only cocomo, assistant or complexity settings, so the built-in table applies (${scaling}). ${CHANGE_RATES}`;
  }
  return `Hours table: ${name}. ${CHANGE_RATES}`;
}

// The rating name of each entry whose value is not the nominal one, as "NAME rating".
function nonNominal(values, table) {
  const out = [];
  for (const name of Object.keys(table)) {
    const idx = table[name].findIndex((v) => v === values[name]);
    if (idx >= 0 && RATINGS[idx] !== 'nominal') out.push(`${name} ${RATINGS[idx].replace(/_/g, ' ')}`);
  }
  return out;
}

const COCOMO_CHANGE = `To change it, add or edit the "cocomo" entry of the rates file (see How to change the hours table).`;

function cocomoItems(c) {
  const sum = Object.values(c.scale).reduce((s, v) => s + v, 0);
  const b = 0.91 + 0.01 * sum;
  const em = Object.values(c.multipliers).reduce((p, v) => p * v, 1);
  const items = [
    `COCOMO: A ${c.a}, exponent B ${b.toFixed(4)} (scale-factor sum ${sum.toFixed(2)}), effort multipliers ` +
      `product ${em.toFixed(2)}, ${c.hoursPerPersonMonth} hours per person-month` +
      (c.calibration ? `, lines counted ${c.lines ?? 'gross'}. ` : '. ') +
      COCOMO_CHANGE,
  ];
  const odd = [...nonNominal(c.scale, SCALE_FACTORS), ...nonNominal(c.multipliers, EFFORT_MULTIPLIERS)];
  items.push(
    odd.length === 0
      ? `All scale factors and effort multipliers are nominal. ${COCOMO_CHANGE}`
      : `Not nominal: ${odd.join(', ')}. All others are nominal. ${COCOMO_CHANGE}`,
  );
  if (c.calibration) items.push(factorItem(c));
  return items;
}

const factor3 = (f) => f.toFixed(3);
const FACTOR_CHANGE = 'To change it, run calibrate --yes, which writes only cocomo.factors.';

// The calibration factors in effect, per scope.
function factorItem(c) {
  const scopes = Object.keys(c.factors ?? {});
  const rest = typeof c.factor === 'number' ? `${factor3(c.factor)}` : '1 (not calibrated)';
  if (scopes.length === 0) {
    return typeof c.factor === 'number'
      ? `Calibration factor: ${rest} for every scope. ${FACTOR_CHANGE}`
      : `Calibration: factor 1 (not calibrated). ${FACTOR_CHANGE}`;
  }
  return `Calibration factors: ${scopes.map((s) => `${s} ${factor3(c.factors[s])}`).join(', ')}; every other scope factor ${rest}. ${FACTOR_CHANGE}`;
}

function settings(model) {
  const items = [hoursTableItem(model)];
  if (model.kind === 'report') {
    if (model.limits) {
      items.push(
        `Complexity limits: small up to ${model.limits.small_max} points, medium up to ${model.limits.medium_max}, large above. ` +
          'To change them, add a "complexity" entry with small_max and medium_max to the rates file.',
      );
    }
    if (model.cocomo) items.push(...cocomoItems(model.cocomo));
    items.push(
      model.adjustments === 'file'
        ? `Adjustments: multipliers from an adjustments file. To change them, run adjust (it writes ${PROJECT_ADJUST_FILE}) or use --no-llm-adjust to ignore them.`
        : model.adjustments === 'off'
          ? 'Adjustments: off (--no-llm-adjust), every multiplier is 1. To turn them on, leave the option out.'
          : `Adjustments: none, every multiplier is 1. To add them, run adjust, which writes ${PROJECT_ADJUST_FILE}.`,
    );
  } else {
    items.push('Complexity level: taken from each export. To change it, export again from the project.');
    items.push(
      `${LABELS.cocomo} and the multipliers: as computed by the export authors; ` +
        (model.adjustments === 'off'
          ? `${LABELS.adjManual} ignores them (--no-llm-adjust, every multiplier is 1). To use them, leave the option out.`
          : 'the COCOMO settings are not in an export. To change them, export again with new settings.'),
    );
  }
  return items;
}

// ---- The hours table in effect ----

const usedLevels = (t) => new Set(t.users.map((u) => u.level ?? 'medium'));

function tableCaption(model, t) {
  const src = sourceName(model);
  return `Scope ${t.scope}, from ${src}.` + (t.entryExists ? '' : ` Scope ${t.scope} has no entry, so the default scope applies.`);
}

function userText(u, combine) {
  const who = combine ? `${u.intent} / ${u.person}` : u.intent;
  return `${who} (${levelText(u.level)}${u.implicit ? '; no scope set, so default' : ''})`;
}

function tableLevelHead(t, level) {
  return usedLevels(t).has(level) ? `${level} (used)` : level;
}

const fig = (v, mark) => `${h2(v)}${mark ? '^' : ' '}`;
const anyMark = (t) => t.rows.some((r) => r.fromDefault.small || r.fromDefault.medium || r.fromDefault.large);
const MARK_NOTE = "^ the figure comes from a default (a level default, the scope's default or the default scope), not from the stage's own entry.";

function zeroLines(t) {
  const out = [];
  if (t.rows.length === 0) out.push('Every stage has 0 hours in this scope.');
  if (t.zeroStages.length > 0) out.push(`Stages with 0 hours at every level${t.rows.length > 0 ? ' (not listed above)' : ''}: ${t.zeroStages.join(', ')}.`);
  if (t.noRateStages.length > 0) out.push(`Of these, no entry covers: ${t.noRateStages.join(', ')} (marked no rate).`);
  return out;
}

const COMBINE_TABLE_NOTE =
  'This table is computed from the rates in effect on the machine running combine. An export holds no manual hours, ' +
  "so it may differ from the table its author saw.";

// ---- How to change the hours table ----

/** A valid rates file: a scope with `default`, `stages` and a `levels` entry for `large`, plus `complexity`. */
export const RATES_EXAMPLE = [
  '{',
  '  "default": { "default": 4, "stages": { "code-generation": 40 } },',
  '  "bugfix": {',
  '    "default": 2,',
  '    "stages": { "code-generation": 12 },',
  '    "levels": { "large": { "default": 3, "stages": { "code-generation": 24 } } }',
  '  },',
  '  "complexity": { "small_max": 20, "medium_max": 45 }',
  '}',
];

function changeSteps(model) {
  const counts = builtInCounts();
  return [
    `Create or edit ${PROJECT_RATES_FILE} in the project folder, the one that holds aidlc/. Every command reads it without an option.`,
    'Or pass --rates-file <path> to report, export, combine, dashboard, adjust or calibrate. It replaces the project file for that run.',
    'Rule 1: the file replaces the built-in table completely; nothing is merged. A scope you leave out falls back to the default scope.',
    'Rule 2: a stage not listed in a scope falls back to that scope\'s "default" hours, then to the default scope; with no figure at all it counts 0 and is marked no rate.',
    'Rule 3: every number must be zero or more. A bad file is refused, and the message names the file, the scope and the stage.',
    { text: 'A short valid file (hours per stage; "levels" holds small or large values; "complexity" is optional):', code: RATES_EXAMPLE },
    `To start, copy the rows of the table in this block into the file, one "stages" entry per row (the medium column is the scope's own "stages"). The built-in table has ${plural(counts.stages, 'stage')} in ${plural(counts.scopes.length, 'scope')} (${counts.scopes.join(', ')}).`,
    `To see the effect, run the same command again and read ${LABELS.manual} and the table in this block.`,
    'calibrate --yes changes only the COCOMO factors (cocomo.factors); it never changes the hours table.',
  ];
}

// ---- Inputs per intent ----

function reportRowText(r, calibrated) {
  const pts =
    r.level === null
      ? 'no complexity'
      : `${whole(r.stagePoints + r.idPoints)} points = ${plural(r.stagePoints, 'stage')} + ${plural(r.idPoints, 'requirement ID')}, ${r.level}`;
  const lines = typeof r.lines === 'number' ? `lines: ${whole(r.lines)}` : 'lines: none';
  let s = `${r.intent}: scope ${scopeOf(r)}, ${pts}; ${lines}; ${LABELS.cocomo}: ${typeof r.cocomo === 'number' ? h2(r.cocomo) : 'n/a'}`;
  if (calibrated && typeof r.cocomo === 'number' && r.cocomo > 0 && typeof r.lines === 'number') {
    s += ` (factor ${factor3(r.factor ?? 1)}, ${(r.lines / r.cocomo).toFixed(1)} ${LABELS.linesPerHour})`;
  }
  if (r.noRate > 0) s += `; ${plural(r.noRate, 'stage')} without a rate`;
  return s;
}

const combineRowText = (r) => `${r.intent} / ${r.person}: scope ${scopeOf(r)}, ${levelText(r.level)}, ${LABELS.cocomo} ${cocomoText(r.cocomo)}`;

const inputsTitle = (model) => (model.kind === 'report' ? EXPLAIN_HEADINGS.inputs : EXPLAIN_HEADINGS.inputsCombine);
const rowItems = (model) => model.rows.map((r) => (model.kind === 'report' ? reportRowText(r, isCalibrated(model)) : combineRowText(r)));

// ---- text ----

// Wrap `text` at the width: the first line starts with `first`, the others with `rest`. A word longer
// than the line is never cut; it stands alone on its line.
function wrap(text, first, rest) {
  const lines = [];
  let cur = first;
  let started = false;
  for (const word of text.split(' ')) {
    if (started && cur.length + 1 + word.length > WIDTH) {
      lines.push(cur);
      cur = rest;
      started = false;
    }
    cur += (cur === '' || cur.endsWith(' ') ? '' : ' ') + word;
    started = true;
  }
  lines.push(cur);
  return lines;
}

const bullet = (text) => wrap(text, '-', '  ');

function tableTextLines(model, t) {
  const rows = t.rows.map((r) => [r.stage, fig(r.small, r.fromDefault.small), fig(r.medium, r.fromDefault.medium), fig(r.large, r.fromDefault.large)]);
  const head = ['stage', ...['small', 'medium', 'large'].map((l) => tableLevelHead(t, l))];
  const all = [head, ...rows];
  const w = head.map((_, i) => Math.max(...all.map((r) => r[i].length)));
  const line = (r) => `  ${r.map((c, i) => (i === 0 ? c.padEnd(w[i]) : c.padStart(w[i]))).join('  ')}`.trimEnd();
  return rows.length === 0 ? [] : [line(head), `  ${w.map((n) => '-'.repeat(n)).join('  ')}`, ...rows.map(line)];
}

/**
 * The text block: an empty line, `How the hours are worked out:`, then the five parts. No trailing newline.
 * Every line is at most 100 characters; a name longer than that stands alone on its line, never cut.
 */
export function explainText(model) {
  const combine = model.kind === 'combine';
  const out = ['', `${EXPLAIN_TITLE}:`, `${EXPLAIN_HEADINGS.figures}:`, ...wrap(exampleContext(model), '', '  ')];
  for (const f of figureItems(model)) {
    out.push(...bullet(`${f.name}: ${f.sentence}`), ...wrap(f.formula, '  ', '    '));
    if (f.example) out.push(...wrap(f.example, '  ', '    '));
  }
  for (const m of markItems(model)) out.push(...bullet(m));
  for (const n of figureNotes(model)) out.push(...bullet(n));
  out.push(`${EXPLAIN_HEADINGS.settings}:`);
  for (const item of settings(model)) out.push(...bullet(item));
  out.push(`${EXPLAIN_HEADINGS.table}:`);
  if (combine) out.push(...wrap(COMBINE_TABLE_NOTE, '', '  '));
  for (const t of model.tables) {
    out.push(...wrap(tableCaption(model, t), '', '  '));
    out.push(...wrap(`Used by: ${t.users.map((u) => userText(u, combine)).join(', ')}.`, '  ', '    '));
    out.push(...tableTextLines(model, t));
    if (anyMark(t)) out.push(...wrap(MARK_NOTE, '  ', '    '));
    for (const z of zeroLines(t)) out.push(...wrap(z, '  ', '    '));
  }
  out.push(`${EXPLAIN_HEADINGS.change}:`);
  changeSteps(model).forEach((s, i) => {
    const n = `${i + 1}.`;
    if (typeof s === 'string') out.push(...wrap(s, n, ' '.repeat(n.length + 1)));
    else {
      out.push(...wrap(s.text, n, ' '.repeat(n.length + 1)));
      for (const c of s.code) out.push(`    ${c}`);
    }
  });
  out.push(`${inputsTitle(model)}:`);
  if (model.rows.length === 0) out.push('- none');
  for (const item of rowItems(model)) out.push(...bullet(item));
  if (model.claude) {
    out.push(`${EXPLAIN_HEADINGS.claude}:`);
    for (const item of claudeItems(model)) out.push(...bullet(item));
    out.push(...priceTextLines(model));
  }
  return out.join('\n');
}

// ---- HTML ----

const li = (text) => `<li>${escapeHtml(text)}</li>`;
const list = (items) => ['<ul>', ...items.map(li), '</ul>'].join('\n');

function figuresHtml(model) {
  const items = figureItems(model).map((f) => {
    const sub = [f.formula, ...(f.example ? [f.example] : [])];
    return `<li><strong>${escapeHtml(f.name)}</strong>: ${escapeHtml(f.sentence)}\n${list(sub)}\n</li>`;
  });
  return [
    `<p>${escapeHtml(exampleContext(model))}</p>`,
    '<ul>',
    ...items,
    ...markItems(model).map(li),
    ...figureNotes(model).map(li),
    '</ul>',
  ].join('\n');
}

function tablesHtml(model) {
  const combine = model.kind === 'combine';
  const parts = [];
  if (combine) parts.push(`<p>${escapeHtml(COMBINE_TABLE_NOTE)}</p>`);
  for (const t of model.tables) {
    parts.push(`<p>${escapeHtml(`Used by: ${t.users.map((u) => userText(u, combine)).join(', ')}.`)}</p>`);
    if (t.rows.length > 0) {
      parts.push(
        renderTable({
          caption: tableCaption(model, t),
          head: ['stage', ...['small', 'medium', 'large'].map((l) => tableLevelHead(t, l))],
          rows: t.rows.map((r) => ({
            cells: [r.stage, ...['small', 'medium', 'large'].map((l) => `${h2(r[l])}${r.fromDefault[l] ? '^' : ''}`)],
          })),
          numeric: [false, true, true, true],
          rowHeaders: 1,
        }),
      );
    } else parts.push(`<p>${escapeHtml(tableCaption(model, t))}</p>`);
    if (anyMark(t)) parts.push(`<p class="note">${escapeHtml(MARK_NOTE)}</p>`);
    for (const z of zeroLines(t)) parts.push(`<p>${escapeHtml(z)}</p>`);
  }
  return parts.join('\n');
}

function changeHtml(model) {
  const items = changeSteps(model).map((s) =>
    typeof s === 'string' ? li(s) : `<li>${escapeHtml(s.text)}\n<pre><code>${escapeHtml(s.code.join('\n'))}</code></pre>\n</li>`,
  );
  return ['<ol>', ...items, '</ol>'].join('\n');
}

/**
 * The page section: an `h2`, five `h3` parts, the definitions, settings and steps as lists, the hours
 * tables and the inputs as tables with a caption and header cells. All text is escaped; no script.
 */
export function explainHtml(model) {
  const report = model.kind === 'report';
  const cal = isCalibrated(model);
  const perHour = (r) => (cal && typeof r.cocomo === 'number' && r.cocomo > 0 && typeof r.lines === 'number' ? (r.lines / r.cocomo).toFixed(1) : '');
  const inputs = renderTable(
    report
      ? {
          caption: inputsTitle(model),
          head: ['intent', 'scope', 'points', 'stages', 'requirement IDs', 'level', 'lines', LABELS.cocomo, ...(cal ? ['factor', LABELS.linesPerHour] : []), 'stages without a rate'],
          rows: model.rows.map((r) => ({
            cells: [
              r.intent,
              scopeOf(r),
              r.level === null ? '' : whole(r.stagePoints + r.idPoints),
              whole(r.stagePoints),
              r.idPoints === null ? '' : whole(r.idPoints),
              levelText(r.level),
              typeof r.lines === 'number' ? whole(r.lines) : 'none',
              cocomoText(r.cocomo),
              ...(cal ? [factor3(r.factor ?? 1), perHour(r)] : []),
              r.noRate > 0 ? whole(r.noRate) : '',
            ],
          })),
          numeric: [false, false, true, true, true, false, true, true, ...(cal ? [true, true] : []), true],
          rowHeaders: 1,
        }
      : {
          caption: inputsTitle(model),
          head: ['intent', 'person', 'scope', 'complexity', LABELS.cocomo],
          rows: model.rows.map((r) => ({ cells: [r.intent, r.person, scopeOf(r), levelText(r.level), cocomoText(r.cocomo)] })),
          numeric: [false, false, false, false, true],
          rowHeaders: 2,
        },
  );
  return [
    `<h2>${EXPLAIN_TITLE}</h2>`,
    `<h3>${EXPLAIN_HEADINGS.figures}</h3>`,
    figuresHtml(model),
    `<h3>${EXPLAIN_HEADINGS.settings}</h3>`,
    list(settings(model)),
    `<h3>${EXPLAIN_HEADINGS.table}</h3>`,
    tablesHtml(model),
    `<h3>${EXPLAIN_HEADINGS.change}</h3>`,
    changeHtml(model),
    `<h3>${inputsTitle(model)}</h3>`,
    inputs,
    ...(model.claude ? [`<h3>${EXPLAIN_HEADINGS.claude}</h3>`, list(claudeItems(model)), priceTableHtml(model)].filter((x) => x !== '') : []),
  ].join('\n');
}

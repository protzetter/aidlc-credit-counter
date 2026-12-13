// The explanation block "How the hours are worked out", added at the end of the `report` and `combine`
// output (text and HTML page). Pure: no file access, no clock, no paths. The definitions are fixed text;
// the settings and the per-intent inputs come in through the model, which `actions.mjs` builds from what
// the run already worked out.
import { MULTIPLIER_MAX, MULTIPLIER_MIN } from './adjust.mjs';
import { EFFORT_MULTIPLIERS, RATINGS, SCALE_FACTORS } from './cocomo.mjs';
import { BOOTSTRAP_STAGES } from './complexity.mjs';
import { escapeHtml, renderTable } from './html.mjs';

/** The heading of the block (text, with a colon) and of the page section (without it). */
export const EXPLAIN_TITLE = 'How the hours are worked out';

const WIDTH = 100;
const h2 = (n) => n.toFixed(2);
const whole = (n) => String(Math.round(n));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * Build the plain model the two renderers read.
 * @param {{kind:'report'|'combine', hoursSource:{kind:'built-in'|'project'|'flag', builtInHours?:boolean},
 *          limits?:{small_max:number, medium_max:number}, cocomo?:object,
 *          adjustments:'file'|'off'|'none', rows:object[]}} input
 *   Report rows: `{intent, level|null, stagePoints, idPoints|null, lines|null, cocomo|null, noRate}`.
 *   Combine rows: `{intent, person, scope, level|null, cocomo|null}`.
 */
export function explainModel({ kind, hoursSource, limits, cocomo, adjustments, rows, calibrated }) {
  return {
    kind,
    hoursSource: { kind: hoursSource.kind, builtInHours: Boolean(hoursSource.builtInHours) },
    limits: limits ? { ...limits } : null,
    cocomo: kind === 'report' && cocomo ? cocomo : null,
    calibrated: kind === 'combine' && Boolean(calibrated),
    adjustments,
    rows: rows.map((r) => ({ ...r })),
  };
}

// ---- the three parts, as lists of plain sentences (shared by the text and the page) ----

function definitions(model) {
  const items = [
    'manual h: the hours the stage would take done by hand, from the hours table for the intent\'s scope ' +
      'and complexity level. A stage with no figure there counts 0 and is marked no rate.',
    'Complexity level: small, medium or large, from the intent\'s points: its distinct stages with a time ' +
      `window (not the ${BOOTSTRAP_STAGES.length} bootstrap stages) plus its requirement IDs. no complexity: the ` +
      'intent has no requirements traceability, so the unscaled medium hours are used.',
    "actual h: the elapsed time of the stage's windows in the audit log. saved h = manual h minus actual h; " +
      'an estimate that may be negative.',
    `adj manual h: manual h times the stage's multiplier (1 with no adjustments file or with --no-llm-adjust), ` +
      `limited to ${MULTIPLIER_MIN} to ${MULTIPLIER_MAX.toFixed(1)}; the * marks a limited one. adj saved h = adj manual h minus actual h.`,
    'cocomo h: a COCOMO II estimate for the lines written to the project during the intent (file writes in ' +
      'the Kiro sessions, not aidlc/, .kiro/ or .git/; tests and docs count): PM = A x KLOC^B x EM and ' +
      'hours = PM x hours per person-month. It is worked out once per intent from all its lines and shared ' +
      'over its stages by their lines, so the subtotal holds the intent figure.',
    'cocomo h is a reference only, not part of saved h, adj saved h or the headline; it is rough below ' +
      'about 2,000 lines. n/a: ' +
      (model.kind === 'combine' ? 'the export has no figure.' : 'the stage (or intent) has no lines written.'),
  ];
  if (isCalibrated(model)) {
    items[4] += " cocomo h is multiplied by the scope's calibration factor (see the settings below).";
  }
  if (model.kind === 'combine') {
    items.push(
      'combine: manual hours are recomputed from the hours table in effect for this run, using each ' +
        "export's scope and complexity level. cocomo h and the multipliers are taken from the exports as " +
        'their authors computed them.',
    );
    if (model.calibrated) {
      items.push('The exported cocomo h figures may be calibrated differently per person, so they are not always comparable.');
    }
  }
  return items;
}

const SCALING = 'small is half and large is double the medium hours';

function hoursTableItem(model) {
  const { kind, builtInHours } = model.hoursSource;
  if (kind === 'built-in') return `Hours table: the built-in table (${SCALING}).`;
  const name = kind === 'flag' ? 'the file given with --rates-file' : "the project's rates file";
  if (builtInHours) {
    return `Hours table: ${name} holds only cocomo, assistant or complexity settings, so the built-in table applies (${SCALING}).`;
  }
  return `Hours table: ${name}.`;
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

function cocomoItems(c) {
  const sum = Object.values(c.scale).reduce((s, v) => s + v, 0);
  const b = 0.91 + 0.01 * sum;
  const em = Object.values(c.multipliers).reduce((p, v) => p * v, 1);
  const items = [
    `COCOMO: A ${c.a}, exponent B ${b.toFixed(4)} (scale-factor sum ${sum.toFixed(2)}), effort multipliers ` +
      `product ${em.toFixed(2)}, ${c.hoursPerPersonMonth} hours per person-month` +
      (c.calibration ? `, lines counted ${c.lines ?? 'gross'}.` : '.'),
  ];
  const odd = [...nonNominal(c.scale, SCALE_FACTORS), ...nonNominal(c.multipliers, EFFORT_MULTIPLIERS)];
  items.push(
    odd.length === 0
      ? 'All scale factors and effort multipliers are nominal.'
      : `Not nominal: ${odd.join(', ')}. All others are nominal.`,
  );
  if (c.calibration) items.push(factorItem(c));
  return items;
}

const factor3 = (f) => f.toFixed(3);

// The calibration factors in effect, per scope.
function factorItem(c) {
  const scopes = Object.keys(c.factors ?? {});
  const rest = typeof c.factor === 'number' ? `${factor3(c.factor)}` : '1 (not calibrated)';
  if (scopes.length === 0) {
    return typeof c.factor === 'number'
      ? `Calibration factor: ${rest} for every scope.`
      : 'Calibration: factor 1 (not calibrated).';
  }
  return `Calibration factors: ${scopes.map((s) => `${s} ${factor3(c.factors[s])}`).join(', ')}; every other scope factor ${rest}.`;
}

function settings(model) {
  const items = [hoursTableItem(model)];
  if (model.kind === 'report') {
    if (model.limits) {
      items.push(`Complexity limits: small up to ${model.limits.small_max} points, medium up to ${model.limits.medium_max}, large above.`);
    }
    if (model.cocomo) items.push(...cocomoItems(model.cocomo));
    items.push(
      model.adjustments === 'file'
        ? 'Adjustments: multipliers from an adjustments file.'
        : model.adjustments === 'off'
          ? 'Adjustments: off (--no-llm-adjust), every multiplier is 1.'
          : 'Adjustments: none, every multiplier is 1.',
    );
  } else {
    items.push('Complexity level: taken from each export.');
    items.push(
      'cocomo h and the multipliers: as computed by the export authors; ' +
        (model.adjustments === 'off' ? 'adj manual h ignores them (--no-llm-adjust, every multiplier is 1).' : 'the COCOMO settings are not in an export.'),
    );
  }
  return items;
}

const levelText = (level) => level ?? 'no complexity';
const cocomoText = (v) => (typeof v === 'number' ? h2(v) : 'n/a');

function reportRowText(r, calibrated) {
  const pts = r.level === null ? 'no complexity' : `${whole(r.stagePoints + r.idPoints)} points = ${plural(r.stagePoints, 'stage')} + ${plural(r.idPoints, 'ID')}, ${r.level}`;
  const lines = typeof r.lines === 'number' ? `lines: ${whole(r.lines)}` : 'lines: none';
  let s = `${r.intent}: ${pts}; ${lines}; cocomo: ${typeof r.cocomo === 'number' ? `${h2(r.cocomo)} h` : 'n/a'}`;
  if (calibrated && typeof r.cocomo === 'number' && r.cocomo > 0 && typeof r.lines === 'number') {
    s += ` (factor ${factor3(r.factor ?? 1)}, ${(r.lines / r.cocomo).toFixed(1)} lines/h)`;
  }
  if (r.noRate > 0) s += `; ${plural(r.noRate, 'stage')} without a rate`;
  return s;
}

const combineRowText = (r) => `${r.intent} / ${r.person}: scope ${r.scope}, ${levelText(r.level)}, cocomo h ${cocomoText(r.cocomo)}`;

const inputsTitle = (model) => (model.kind === 'report' ? 'Inputs per intent' : 'Inputs per intent and person');
const isCalibrated = (model) => Boolean(model.cocomo?.calibration);
const rowItems = (model) => model.rows.map((r) => (model.kind === 'report' ? reportRowText(r, isCalibrated(model)) : combineRowText(r)));

// "- text" wrapped at the width, continuation lines indented by two spaces.
function wrapItem(text) {
  const lines = [];
  let cur = '-';
  let words = 0;
  for (const word of text.split(' ')) {
    if (words > 0 && cur.length + 1 + word.length > WIDTH) {
      lines.push(cur);
      cur = ' ';
      words = 0;
    }
    cur += ` ${word}`;
    words++;
  }
  lines.push(cur);
  return lines;
}

/**
 * The text block: an empty line, `How the hours are worked out:`, the definitions, the settings in
 * effect and the inputs per intent (or per intent and person). No trailing newline.
 */
export function explainText(model) {
  const out = ['', `${EXPLAIN_TITLE}:`];
  for (const item of definitions(model)) out.push(...wrapItem(item));
  out.push('Settings in effect:');
  for (const item of settings(model)) out.push(...wrapItem(item));
  out.push(model.kind === 'report' ? 'Inputs per intent (IDs are requirement IDs):' : `${inputsTitle(model)}:`);
  if (model.rows.length === 0) out.push('- none');
  for (const item of rowItems(model)) out.push(`- ${item}`);
  return out.join('\n');
}

const list = (items) => ['<ul>', ...items.map((i) => `<li>${escapeHtml(i)}</li>`), '</ul>'].join('\n');

/**
 * The page section: an `h2`, the definitions and settings as lists, and the inputs as a table with a
 * caption and header cells. All text is escaped; no script.
 */
export function explainHtml(model) {
  const report = model.kind === 'report';
  const cal = isCalibrated(model);
  const perHour = (r) => (cal && typeof r.cocomo === 'number' && r.cocomo > 0 && typeof r.lines === 'number' ? (r.lines / r.cocomo).toFixed(1) : '');
  const table = renderTable(
    report
      ? {
          caption: inputsTitle(model),
          head: ['intent', 'points', 'stages', 'requirement IDs', 'level', 'lines', 'cocomo h', ...(cal ? ['factor', 'lines/h'] : []), 'stages without a rate'],
          rows: model.rows.map((r) => ({
            cells: [
              r.intent,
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
          numeric: [false, true, true, true, false, true, true, ...(cal ? [true, true] : []), true],
          rowHeaders: 1,
        }
      : {
          caption: inputsTitle(model),
          head: ['intent', 'person', 'scope', 'complexity', 'cocomo h'],
          rows: model.rows.map((r) => ({ cells: [r.intent, r.person, r.scope, levelText(r.level), cocomoText(r.cocomo)] })),
          numeric: [false, false, false, false, true],
          rowHeaders: 2,
        },
  );
  return [
    `<h2>${EXPLAIN_TITLE}</h2>`,
    '<h3>Definitions</h3>',
    list(definitions(model)),
    '<h3>Settings in effect</h3>',
    list(settings(model)),
    `<h3>${inputsTitle(model)}</h3>`,
    table,
  ].join('\n');
}

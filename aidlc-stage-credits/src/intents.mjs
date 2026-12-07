// Pure logic for the all-intents report. No file access: the audit texts and the credit records come in.
import { parseStageWindows } from './lib.mjs';
import { DEFAULT_SCOPE, resolveHours } from './rates.mjs';
import { applyAdjustments } from './adjust.mjs';
import { allocateCocomo } from './cocomo.mjs';
import { stageCodeLines } from './changes.mjs';
import { renderPage, renderTable } from './html.mjs';

export const OUTSIDE_ANY = 'outside any stage';
const SUBTOTAL = 'subtotal';

/**
 * Add credits per intent and stage across all the given intents.
 * Each intent's windows come from `parseStageWindows(text)` with no `now`, so a window still open
 * ends at that audit's last time. A record goes to the window with start <= t < end across ALL
 * intents (the latest-starting one when several match, the later intent when starts are equal),
 * otherwise to "outside any stage" once for the whole project.
 * @param {{intent:string,text:string}[]} audits intents in the order to show
 * @param {{timestamp:number,credits:number}[]} records
 * @returns {{rows:{intent:string,stage:string,credits:number}[],outside:number,total:number}}
 */
export function attributeIntents(audits, records) {
  const rows = [];
  const rowOf = new Map();
  const windows = [];
  for (const a of audits) {
    for (const w of parseStageWindows(a.text)) {
      const key = JSON.stringify([a.intent, w.stage]);
      if (!rowOf.has(key)) {
        const row = { intent: a.intent, stage: w.stage, credits: 0 };
        rowOf.set(key, row);
        rows.push(row);
      }
      windows.push({ ...w, row: rowOf.get(key) });
    }
  }
  let outside = 0;
  let total = 0;
  for (const r of records) {
    total += r.credits;
    let hit = null;
    for (const w of windows) {
      if (r.timestamp >= w.start && r.timestamp < w.end && (!hit || w.start >= hit.start)) hit = w;
    }
    if (hit) hit.row.credits += r.credits;
    else outside += r.credits;
  }
  return { rows, outside, total };
}

const HOUR_MS = 3600000;

/** Elapsed hours per stage: the sum of its stage windows. @returns {Map<string,number>} */
export function stageElapsedHours(windows) {
  const out = new Map();
  for (const w of windows) out.set(w.stage, (out.get(w.stage) ?? 0) + (w.end - w.start) / HOUR_MS);
  return out;
}

/**
 * Code size per intent and stage: the lines added in the files written during the stage's windows
 * (see `stageCodeLines`). Windows come from `parseStageWindows(text)` with no `now`, as for the hours.
 * @param {{intent:string,text:string}[]} audits
 * @param {{timestamp:number,path:string,added?:number}[]} writes from `readFileWrites`
 * @returns {Map<string,Map<string,number>>}
 */
export function stageSizes(audits, writes, projectRoot) {
  const out = new Map();
  for (const a of audits) {
    const byStage = new Map();
    for (const w of parseStageWindows(a.text)) {
      if (!byStage.has(w.stage)) byStage.set(w.stage, []);
      byStage.get(w.stage).push(w);
    }
    const sizes = new Map();
    for (const [stage, windows] of byStage) sizes.set(stage, stageCodeLines(writes, windows, projectRoot));
    out.set(a.intent, sizes);
  }
  return out;
}

/**
 * Manual, actual and saved hours per intent and stage (saved = manual - actual; may be negative).
 * Windows come from `parseStageWindows(text)` with no `now`, so an open window ends at that audit's
 * last time, as for credits. Rows come in the same order as `attributeIntents`. With `cocomo`
 * (`{settings, sizes}`, sizes from `stageSizes`) every row gets `cocomo`, its share of the intent's
 * COCOMO II figure (computed once on the intent's total lines, split by share of lines), or null when
 * the stage has no lines; the total gets the sum of the shares (`cocomo`).
 * @param {{intent:string,text:string}[]} audits
 * @param {Map<string,string>|Record<string,string>} scopes intent name to scope (missing = default)
 * @param {object} rates from `loadRates`
 * @returns {{rows:{intent:string,scope:string,stage:string,manual:number,actual:number,saved:number,noRate:boolean,cocomo:number|null}[],
 *            total:{manual:number,actual:number,saved:number,noRateCount:number}}}
 */
export function computeHours(audits, scopes, rates, complexity, cocomo) {
  const rows = [];
  const noComplexity = new Set();
  for (const a of audits) {
    const scope = (scopes instanceof Map ? scopes.get(a.intent) : scopes[a.intent]) || DEFAULT_SCOPE;
    const lv = complexity instanceof Map ? complexity.get(a.intent) : complexity ? complexity[a.intent] : undefined;
    const level = lv || null;
    if (!level) noComplexity.add(a.intent);
    for (const [stage, actual] of stageElapsedHours(parseStageWindows(a.text))) {
      const { hours, noRate } = resolveHours(rates, scope, stage, level);
      rows.push({ intent: a.intent, scope, level, stage, manual: hours, actual, saved: hours - actual, noRate, cocomo: null });
    }
  }
  if (cocomo) {
    // Once per intent on the total lines of its stages, split to the stages by share of lines.
    const byIntent = new Map();
    for (const r of rows) {
      if (!byIntent.has(r.intent)) byIntent.set(r.intent, new Map());
      byIntent.get(r.intent).set(r.stage, cocomo.sizes.get(r.intent)?.get(r.stage));
    }
    const shares = new Map([...byIntent].map(([i, sizes]) => [i, allocateCocomo(sizes, cocomo.settings).shares]));
    for (const r of rows) r.cocomo = shares.get(r.intent)?.get(r.stage) ?? null;
  }
  const total = {
    manual: 0,
    actual: 0,
    saved: 0,
    noRateCount: 0,
    noComplexityCount: noComplexity.size,
    cocomo: 0,
  };
  for (const r of rows) {
    total.manual += r.manual;
    total.actual += r.actual;
    total.saved += r.saved;
    if (r.noRate) total.noRateCount++;
    if (r.cocomo !== null) {
      total.cocomo += r.cocomo;
    }
  }
  return { rows, total };
}

const h2 = (n) => n.toFixed(2);

/** The headline line: overall estimated hours saved, with a note when stages had no rate. */
export function hoursHeadline(total) {
  let s = `Estimated hours saved: ${h2(total.saved)} h (manual ${h2(total.manual)} h minus actual ${h2(total.actual)} h; an estimate).`;
  if (total.noRateCount > 0) {
    s += ` Leaves out ${total.noRateCount} stage${total.noRateCount === 1 ? '' : 's'} without a rate.`;
  }
  if (total.noComplexityCount > 0) {
    const n = total.noComplexityCount;
    s += ` ${n} intent${n === 1 ? '' : 's'} had no complexity; ${n === 1 ? 'its' : 'their'} manual hours are the unscaled medium figures.`;
  }
  if (typeof total.adjManual === 'number') {
    s += ` Adjusted: ${h2(total.adjSaved)} h saved (manual ${h2(total.adjManual)} h).`;
  }
  return s;
}

/**
 * The report with hours as data, read by the text and the HTML renderers: `head` (the seven figure
 * columns), `body` (rows `{intent, stage, cells, kind?}`; `null` is a rule line in the text; `kind` is
 * `subtotal` or `total`) and `footnote` (the limited-multiplier note, or null).
 */
export function reportModel(totals, rawHours) {
  const hours = typeof rawHours.total.adjManual === 'number' ? rawHours : applyAdjustments(rawHours, null);
  const key = (i, s) => JSON.stringify([i, s]);
  const byKey = new Map(hours.rows.map((r) => [key(r.intent, r.stage), r]));
  const manualText = (r) => (r.noRate ? `${h2(r.manual)} no rate` : h2(r.manual));
  const adjText = (h) => h2(h.adjManual) + (h.clamped ? '*' : '');
  const cocomoText = (h) => (typeof h.cocomo === 'number' ? h2(h.cocomo) : 'n/a');
  const cells = (r) => [
    r.credits.toFixed(3),
    r.h ? manualText(r.h) : '',
    r.h ? h2(r.h.actual) : '',
    r.h ? h2(r.h.saved) : '',
    r.h ? adjText(r.h) : '',
    r.h ? cocomoText(r.h) : '',
    r.h ? h2(r.h.adjSaved) : '',
  ];
  const groups = [];
  for (const r of totals.rows) {
    const last = groups[groups.length - 1];
    const h = byKey.get(key(r.intent, r.stage));
    const row = { ...r, h };
    if (last && last.intent === r.intent) last.rows.push(row);
    else groups.push({ intent: r.intent, label: h ? `${r.intent} (${h.level ?? 'no complexity'})` : r.intent, rows: [row] });
  }
  const sum = (rows, f) => rows.reduce((s, r) => s + (r.h ? f(r.h) : 0), 0);
  const cocomoOf = (rows) => {
    const eligible = rows.filter((r) => r.h && typeof r.h.cocomo === 'number');
    return { sum: eligible.reduce((s, r) => s + r.h.cocomo, 0), n: eligible.length };
  };
  const cocomoCell = (c) => (c.n > 0 ? h2(c.sum) : 'n/a');
  const body = [];
  const addGroupTotal = (label, credits, m, a, s, am, c, as) => ({
    intent: '',
    stage: label,
    kind: label === SUBTOTAL ? 'subtotal' : 'total',
    cells: [credits.toFixed(3), h2(m), h2(a), h2(s), h2(am), c, h2(as)],
  });
  for (const g of groups) {
    g.rows.forEach((r, i) => body.push({ intent: i === 0 ? g.label : '', stage: r.stage, cells: cells(r) }));
    const gc = cocomoOf(g.rows);
    body.push(
      addGroupTotal(
        SUBTOTAL,
        g.rows.reduce((s, r) => s + r.credits, 0),
        sum(g.rows, (x) => x.manual),
        sum(g.rows, (x) => x.actual),
        sum(g.rows, (x) => x.saved),
        sum(g.rows, (x) => x.adjManual),
        cocomoCell(gc),
        sum(g.rows, (x) => x.adjSaved),
      ),
    );
    body.push(null);
  }
  const all = cocomoOf(groups.flatMap((g) => g.rows));
  body.push({ intent: '', stage: OUTSIDE_ANY, cells: [totals.outside.toFixed(3), '', '', '', '', '', ''] }, null);
  body.push(addGroupTotal('TOTAL', totals.total, hours.total.manual, hours.total.actual, hours.total.saved, hours.total.adjManual, cocomoCell(all), hours.total.adjSaved));
  const head = ['credits', 'manual h', 'actual h', 'saved h', 'adj manual h', 'cocomo h', 'adj saved h'];
  const footnote = hours.total.clampedCount > 0 ? '* multiplier limited to the 0.25 to 4.0 range.' : null;
  return { head, body, footnote };
}

function formatWithHours(totals, rawHours) {
  const { head, body, footnote } = reportModel(totals, rawHours);
  const rows = body.filter(Boolean);
  const w1 = Math.max('intent'.length, ...rows.map((r) => r.intent.length));
  const w2 = Math.max('stage'.length, OUTSIDE_ANY.length, SUBTOTAL.length, 'TOTAL'.length, ...totals.rows.map((r) => r.stage.length));
  const w = head.map((t, i) => Math.max(t.length, ...rows.map((r) => r.cells[i].length)));
  const line = (a, b, c) => `${a.padEnd(w1)}  ${b.padEnd(w2)}  ${c.map((x, i) => x.padStart(w[i])).join('  ')}`.trimEnd();
  const rule = line('-'.repeat(w1), '-'.repeat(w2), w.map((n) => '-'.repeat(n)));
  const out = [line('intent', 'stage', head), rule];
  for (const r of body) out.push(r === null ? rule : line(r.intent, r.stage, r.cells));
  if (footnote) out.push(footnote);
  return out.join('\n');
}

/**
 * The HTML page for the report with hours: the headline and the summary line, one table with the same
 * cells as the text, and the footnote. `model` comes from `reportModel`.
 * @param {{head:string[], body:(object|null)[], footnote:string|null}} model
 * @param {{headline:string, summary:string}} lines the first two lines of the text report
 */
export function reportHtml(model, { headline, summary }) {
  const table = renderTable({
    caption: 'Credits and estimated hours per intent and stage',
    head: ['intent', 'stage', ...model.head],
    rows: model.body.filter(Boolean).map((r) => ({ cells: [r.intent, r.stage, ...r.cells], ...(r.kind ? { kind: r.kind } : {}) })),
    numeric: [false, false, ...model.head.map(() => true)],
    rowHeaders: 2,
  });
  return renderPage({
    title: 'Stage credits report',
    headline: [headline, summary],
    sections: [table],
    notes: model.footnote ? [model.footnote] : [],
  });
}

/**
 * Plain text table: intent, stage, credits (3 decimals), then the outside line and the total.
 * With `hours` (from `computeHours`) the manual, actual and saved hour columns are added, with a
 * subtotal per intent and a total; the caller prints `hoursHeadline` above the table.
 */
export function formatIntentsReport(totals, hours) {
  if (hours) return formatWithHours(totals, hours);
  const w1 = Math.max('intent'.length, ...totals.rows.map((r) => r.intent.length));
  const w2 = Math.max(
    'stage'.length,
    OUTSIDE_ANY.length,
    SUBTOTAL.length,
    'TOTAL'.length,
    ...totals.rows.map((r) => r.stage.length),
  );
  const line = (a, b, c) => `${a.padEnd(w1)}  ${b.padEnd(w2)}  ${c.padStart(10)}`;
  const rule = line('-'.repeat(w1), '-'.repeat(w2), '-'.repeat(10));
  // Group consecutive rows by intent, in the existing order.
  const groups = [];
  for (const r of totals.rows) {
    const last = groups[groups.length - 1];
    if (last && last.intent === r.intent) last.rows.push(r);
    else groups.push({ intent: r.intent, rows: [r] });
  }
  const out = [line('intent', 'stage', 'credits'), rule];
  for (const g of groups) {
    g.rows.forEach((r, i) => out.push(line(i === 0 ? g.intent : '', r.stage, r.credits.toFixed(3))));
    out.push(line('', SUBTOTAL, g.rows.reduce((s, r) => s + r.credits, 0).toFixed(3)));
    out.push(rule);
  }
  out.push(line('', OUTSIDE_ANY, totals.outside.toFixed(3)), rule, line('', 'TOTAL', totals.total.toFixed(3)));
  return out.join('\n');
}

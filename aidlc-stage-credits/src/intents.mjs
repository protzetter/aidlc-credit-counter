// Pure logic for the all-intents report. No file access: the audit texts and the credit records come in.
import { parseStageWindows } from './lib.mjs';
import { DEFAULT_SCOPE, resolveHours } from './rates.mjs';
import { applyAdjustments } from './adjust.mjs';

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
 * Manual, actual and saved hours per intent and stage (saved = manual - actual; may be negative).
 * Windows come from `parseStageWindows(text)` with no `now`, so an open window ends at that audit's
 * last time, as for credits. Rows come in the same order as `attributeIntents`.
 * @param {{intent:string,text:string}[]} audits
 * @param {Map<string,string>|Record<string,string>} scopes intent name to scope (missing = default)
 * @param {object} rates from `loadRates`
 * @returns {{rows:{intent:string,scope:string,stage:string,manual:number,actual:number,saved:number,noRate:boolean}[],
 *            total:{manual:number,actual:number,saved:number,noRateCount:number}}}
 */
export function computeHours(audits, scopes, rates, complexity) {
  const rows = [];
  const noComplexity = new Set();
  for (const a of audits) {
    const scope = (scopes instanceof Map ? scopes.get(a.intent) : scopes[a.intent]) || DEFAULT_SCOPE;
    const lv = complexity instanceof Map ? complexity.get(a.intent) : complexity ? complexity[a.intent] : undefined;
    const level = lv || null;
    if (!level) noComplexity.add(a.intent);
    for (const [stage, actual] of stageElapsedHours(parseStageWindows(a.text))) {
      const { hours, noRate } = resolveHours(rates, scope, stage, level);
      rows.push({ intent: a.intent, scope, level, stage, manual: hours, actual, saved: hours - actual, noRate });
    }
  }
  const total = { manual: 0, actual: 0, saved: 0, noRateCount: 0, noComplexityCount: noComplexity.size };
  for (const r of rows) {
    total.manual += r.manual;
    total.actual += r.actual;
    total.saved += r.saved;
    if (r.noRate) total.noRateCount++;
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

function formatWithHours(totals, rawHours) {
  const hours = typeof rawHours.total.adjManual === 'number' ? rawHours : applyAdjustments(rawHours, null);
  const key = (i, s) => JSON.stringify([i, s]);
  const byKey = new Map(hours.rows.map((r) => [key(r.intent, r.stage), r]));
  const manualText = (r) => (r.noRate ? `${h2(r.manual)} no rate` : h2(r.manual));
  const adjText = (h) => h2(h.adjManual) + (h.clamped ? '*' : '');
  const cells = (r) => [
    r.credits.toFixed(3),
    r.h ? manualText(r.h) : '',
    r.h ? h2(r.h.actual) : '',
    r.h ? h2(r.h.saved) : '',
    r.h ? adjText(r.h) : '',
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
  const body = [];
  const addGroupTotal = (label, credits, m, a, s, am, as) => ({
    intent: '',
    stage: label,
    cells: [credits.toFixed(3), h2(m), h2(a), h2(s), h2(am), h2(as)],
  });
  for (const g of groups) {
    g.rows.forEach((r, i) => body.push({ intent: i === 0 ? g.label : '', stage: r.stage, cells: cells(r) }));
    body.push(
      addGroupTotal(
        SUBTOTAL,
        g.rows.reduce((s, r) => s + r.credits, 0),
        sum(g.rows, (x) => x.manual),
        sum(g.rows, (x) => x.actual),
        sum(g.rows, (x) => x.saved),
        sum(g.rows, (x) => x.adjManual),
        sum(g.rows, (x) => x.adjSaved),
      ),
    );
    body.push(null);
  }
  body.push({ intent: '', stage: OUTSIDE_ANY, cells: [totals.outside.toFixed(3), '', '', '', '', ''] }, null);
  body.push(addGroupTotal('TOTAL', totals.total, hours.total.manual, hours.total.actual, hours.total.saved, hours.total.adjManual, hours.total.adjSaved));
  const head = ['credits', 'manual h', 'actual h', 'saved h', 'adj manual h', 'adj saved h'];
  const w1 = Math.max('intent'.length, ...groups.map((g) => g.label.length));
  const w2 = Math.max('stage'.length, OUTSIDE_ANY.length, SUBTOTAL.length, 'TOTAL'.length, ...totals.rows.map((r) => r.stage.length));
  const w = head.map((t, i) => Math.max(t.length, ...body.filter(Boolean).map((r) => r.cells[i].length)));
  const line = (a, b, c) => `${a.padEnd(w1)}  ${b.padEnd(w2)}  ${c.map((x, i) => x.padStart(w[i])).join('  ')}`.trimEnd();
  const rule = line('-'.repeat(w1), '-'.repeat(w2), w.map((n) => '-'.repeat(n)));
  const out = [line('intent', 'stage', head), rule];
  for (const r of body) out.push(r === null ? rule : line(r.intent, r.stage, r.cells));
  if (hours.total.clampedCount > 0) out.push('* multiplier limited to the 0.25 to 4.0 range.');
  return out.join('\n');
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

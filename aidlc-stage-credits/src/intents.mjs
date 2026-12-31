// Pure logic for the all-intents report. No file access: the audit texts and the credit records come in.
import { parseStageWindows, stageIdleMs } from './lib.mjs';
import { DEFAULT_SCOPE, DEFAULT_CREDIT_COST, resolveHours } from './rates.mjs';
import { applyAdjustments } from './adjust.mjs';
import { LABELS, hoursText } from './labels.mjs';
import { allocateCocomo, factorFor } from './cocomo.mjs';
import { stageCodeLines, stageCodeLinesNet } from './changes.mjs';
import { addRecord, freshTokens, isPartial, mergeFigures, newFigures } from './claude.mjs';
import { formatDollars, kiroPico, picoToDollars } from './prices.mjs';
import { SORT_SCRIPT, escapeHtml, renderPage, renderTable } from './html.mjs';
import { CHART_CSS, CHART_SCRIPT, SERIES_COLOURS, barChart, timelineChart } from './charts.mjs';

export const OUTSIDE_ANY = 'outside any stage';
const SUBTOTAL = 'subtotal';

/**
 * Add credits per intent and stage across all the given intents.
 * Each intent's windows come from `parseStageWindows(text)` with no `now`, so a window still open
 * ends at that audit's last time. A record goes to the window with start <= t < end across ALL
 * intents (the latest-starting one when several match, the later intent when starts are equal),
 * otherwise to "outside any stage" once for the whole project.
 * @param {{intent:string,text:string}[]} audits intents in the order to show
 * @param {{timestamp:number,credits:number}[]} records Kiro credit records
 * @param {{records:object[], prices:object}|null} [claude] Claude Code records (from `readClaudeUsage`) and the price table; when given,
 *   each row gets `claude` figures (null when no record falls in it) and the result gets `claude:{outside,total}` and `tools`
 * @param {{kiro:boolean, claude:boolean}|null} [tools] which tools have data (default: Kiro yes, Claude Code when it has records)
 * @returns {{rows:{intent:string,stage:string,credits:number,claude?:object|null}[],outside:number,total:number}}
 */
export function attributeIntents(audits, records, claude = null, tools = null) {
  const rows = [];
  const rowOf = new Map();
  const windows = [];
  for (const a of audits) {
    for (const w of parseStageWindows(a.text)) {
      const key = JSON.stringify([a.intent, w.stage]);
      if (!rowOf.has(key)) {
        const row = { intent: a.intent, stage: w.stage, credits: 0 };
        if (claude) row.claude = null;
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
  if (!claude) return { rows, outside, total };
  // Claude Code records go to the same windows by the same rule, independently of Kiro (BR1.4).
  let outsideFig = null;
  const all = newFigures();
  for (const r of claude.records) {
    let hit = null;
    for (const w of windows) {
      if (r.time >= w.start && r.time < w.end && (!hit || w.start >= hit.start)) hit = w;
    }
    addRecord(all, r, claude.prices);
    if (hit) {
      hit.row.claude ??= newFigures();
      addRecord(hit.row.claude, r, claude.prices);
    } else {
      outsideFig ??= newFigures();
      addRecord(outsideFig, r, claude.prices);
    }
  }
  return {
    rows,
    outside,
    total,
    claude: { outside: outsideFig, total: all },
    tools: tools ?? { kiro: true, claude: claude.records.length > 0 },
  };
}

const HOUR_MS = 3600000;

/**
 * Actual hours per stage: the sum of its stage windows, less the time spent waiting for the person
 * (`idle`, milliseconds per stage from `stageIdleMs`). Never below 0.
 * @returns {Map<string,number>}
 */
export function stageElapsedHours(windows, idle) {
  const out = new Map();
  for (const w of windows) out.set(w.stage, (out.get(w.stage) ?? 0) + (w.end - w.start) / HOUR_MS);
  if (idle) for (const [stage, ms] of idle) if (out.has(stage)) out.set(stage, Math.max(0, out.get(stage) - ms / HOUR_MS));
  return out;
}

/**
 * Code size per intent and stage: the lines added in the files written during the stage's windows
 * (see `stageCodeLines`). Windows come from `parseStageWindows(text)` with no `now`, as for the hours.
 * @param {{intent:string,text:string}[]} audits
 * @param {{timestamp:number,path:string,added?:number}[]} writes from `readFileWrites`
 * @returns {Map<string,Map<string,number>>}
 */
export function stageSizes(audits, writes, projectRoot, lines = 'gross') {
  const out = new Map();
  for (const a of audits) {
    const byStage = new Map();
    for (const w of parseStageWindows(a.text)) {
      if (!byStage.has(w.stage)) byStage.set(w.stage, []);
      byStage.get(w.stage).push(w);
    }
    if (lines === 'net') {
      out.set(a.intent, stageCodeLinesNet(writes, byStage, projectRoot));
      continue;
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
    for (const [stage, actual] of stageElapsedHours(parseStageWindows(a.text), stageIdleMs(a.text))) {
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
    const scopeOf = new Map(rows.map((r) => [r.intent, r.scope]));
    for (const r of rows) {
      const raw = shares.get(r.intent)?.get(r.stage) ?? null;
      r.cocomoRaw = raw;
      r.cocomo = raw === null ? null : raw * factorFor(cocomo.settings, scopeOf.get(r.intent));
    }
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

const plainCount = (n, word) => `${n} ${word}`;

/** The said-once note under every table with dollar figures (BR2.4). */
export const DOLLAR_NOTE = 'Dollar figures are estimates, rounded to the cent when shown; shown parts may not add exactly to a shown total.';

/** Claude Code tokens of a figure without the cache reads, with thousands separators, or `n/a` when the tool has no record there (BR3.5). */
export function tokensText(fig) {
  return fig ? freshTokens(fig).toLocaleString('en-US') : 'n/a';
}

/** The count words that go beside a partial dollar figure. */
export function partialNotes(fig) {
  const parts = [];
  if (fig.unpriced > 0) parts.push(plainCount(fig.unpriced, fig.unpriced === 1 ? 'record without a price' : 'records without a price'));
  if (fig.incomplete > 0) parts.push(plainCount(fig.incomplete, 'incomplete'));
  return parts;
}

/**
 * Claude Code dollars of a figure: `n/a` with no record, `no price` when every record lacks a price,
 * else the dollars, with `partial` and the counts when some records are left out (BR2.3, BR3.5, BR3.9).
 */
export function dollarsText(fig) {
  if (!fig) return 'n/a';
  if (fig.records > 0 && fig.unpriced === fig.records) return `${LABELS.noPrice} (${fig.unpriced} record${fig.unpriced === 1 ? '' : 's'})`;
  const notes = partialNotes(fig);
  return formatDollars(fig.pico) + (notes.length > 0 ? ` ${LABELS.partial} (${notes.join(', ')})` : '');
}

/** Total dollars of Kiro credits and a Claude Code figure; marked partial when the Claude Code part is. */
export function totalDollarsText(credits, fig, creditCost) {
  return formatDollars(kiroPico(credits, creditCost) + (fig ? fig.pico : 0n)) + (isPartial(fig) ? ` ${LABELS.partial}` : '');
}

/**
 * The line under the hours headline: the estimated cost and its two parts (BR3.3). `kiro` and `claude`
 * say which tools have data; `claudeFigure` is the whole project's Claude Code figures (or null).
 */
export function costLine(totals, creditCost = DEFAULT_CREDIT_COST) {
  const tools = totals.tools ?? { kiro: true, claude: false };
  const fig = totals.claude && totals.claude.total.records > 0 ? totals.claude.total : null;
  const total = kiroPico(totals.total, creditCost) + (fig ? fig.pico : 0n);
  const parts = [];
  if (tools.kiro) parts.push(`Kiro ${totals.total.toFixed(3)} credits at ${creditCost} each = ${formatDollars(kiroPico(totals.total, creditCost))}`);
  if (tools.claude && fig) parts.push(`Claude Code ${formatDollars(fig.pico)}${isPartial(fig) ? ` ${LABELS.partial} (${partialNotes(fig).join(', ')})` : ''}`);
  return `Estimated cost: ${formatDollars(total)} dollars (an estimate${isPartial(fig) ? `, ${LABELS.partial}` : ''}; ${parts.join(' plus ')}).`;
}

/** Plain dollars number of pico-dollars, for chart values. */
export const dollarsValue = picoToDollars;

/**
 * The one-intent table of `export`: stage, then the usage columns of the tools present, the outside line
 * and the TOTAL. `totals` is the result of `attribute(windows, records, claude)` plus `tools`.
 */
export function formatStageUsage(totals, { creditCost = DEFAULT_CREDIT_COST } = {}) {
  const tools = totals.tools ?? { kiro: true, claude: false };
  const head = ['stage', ...(tools.kiro ? [LABELS.kiroCredits] : []), ...(tools.claude ? [LABELS.claudeTokens, LABELS.claudeDollars] : []), LABELS.totalDollars];
  const cellsOf = (credits, fig) => [
    ...(tools.kiro ? [credits.toFixed(3)] : []),
    ...(tools.claude ? [tokensText(fig), dollarsText(fig)] : []),
    totalDollarsText(credits, fig, creditCost),
  ];
  const all = totals.claude && totals.claude.total.records > 0 ? totals.claude.total : null;
  const rows = [
    ...totals.stages.map((s) => [s.stage, ...cellsOf(s.credits, s.claude ?? null)]),
    ['outside a stage', ...cellsOf(totals.outside, totals.claude?.outside ?? null)],
  ];
  const total = ['TOTAL', ...cellsOf(totals.total, all)];
  const w = head.map((t, i) => Math.max(t.length, ...[...rows, total].map((r) => r[i].length)));
  const line = (r) => r.map((c, i) => (i === 0 ? c.padEnd(w[i]) : c.padStart(w[i]))).join('  ').trimEnd();
  const rule = line(w.map((n) => '-'.repeat(n)));
  return [line(head), rule, ...rows.map(line), rule, line(total), DOLLAR_NOTE].join('\n');
}

/** The headline line: overall estimated hours saved, with a note when stages had no rate. */
export function hoursHeadline(total) {
  let s = `Estimated hours saved: ${hoursText(total.saved)} (manual ${hoursText(total.manual)} minus actual ${hoursText(total.actual)}; an estimate).`;
  if (total.noRateCount > 0) {
    s += ` Leaves out ${total.noRateCount} stage${total.noRateCount === 1 ? '' : 's'} without a rate.`;
  }
  if (total.noComplexityCount > 0) {
    const n = total.noComplexityCount;
    s += ` ${n} intent${n === 1 ? '' : 's'} had no complexity; ${n === 1 ? 'its' : 'their'} manual hours are the unscaled medium figures.`;
  }
  if (typeof total.adjManual === 'number') {
    s += ` Adjusted: ${hoursText(total.adjSaved)} saved (manual ${hoursText(total.adjManual)}).`;
  }
  return s;
}

/**
 * The report with hours as data, read by the text and the HTML renderers: `head` (the seven figure
 * columns), `body` (rows `{intent, stage, cells, kind?}`; `null` is a rule line in the text; `kind` is
 * `subtotal` or `total`) and `footnote` (the limited-multiplier note, or null).
 */
export function reportModel(totals, rawHours, { creditCost = DEFAULT_CREDIT_COST } = {}) {
  const hours = typeof rawHours.total.adjManual === 'number' ? rawHours : applyAdjustments(rawHours, null);
  const key = (i, s) => JSON.stringify([i, s]);
  const byKey = new Map(hours.rows.map((r) => [key(r.intent, r.stage), r]));
  const manualText = (r) => (r.noRate ? `${h2(r.manual)} no rate` : h2(r.manual));
  const adjText = (h) => h2(h.adjManual) + (h.clamped ? '*' : '');
  const cocomoText = (h) => (typeof h.cocomo === 'number' ? h2(h.cocomo) : 'n/a');
  // The usage columns: Kiro credits when Kiro has data, Claude Code tokens and dollars when Claude Code
  // has data, and the total dollars always (BR3.1, BR3.4).
  const tools = totals.tools ?? { kiro: true, claude: false };
  const usageHead = [...(tools.kiro ? [LABELS.kiroCredits] : []), ...(tools.claude ? [LABELS.claudeTokens, LABELS.claudeDollars] : []), LABELS.totalDollars];
  const usageCells = (credits, fig) => [
    ...(tools.kiro ? [credits.toFixed(3)] : []),
    ...(tools.claude ? [tokensText(fig), dollarsText(fig)] : []),
    totalDollarsText(credits, fig, creditCost),
  ];
  const cells = (r) => [
    ...usageCells(r.credits, r.claude ?? null),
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
  const addGroupTotal = (label, usage, m, a, s, am, c, as) => ({
    intent: '',
    stage: label,
    kind: label === SUBTOTAL ? 'subtotal' : 'total',
    cells: [...usage, h2(m), h2(a), h2(s), h2(am), c, h2(as)],
  });
  const summary = [];
  for (const g of groups) {
    g.rows.forEach((r, i) => body.push({ intent: i === 0 ? g.label : '', stage: r.stage, cells: cells(r) }));
    const gc = cocomoOf(g.rows);
    const credits = g.rows.reduce((s, r) => s + r.credits, 0);
    const claudeFig = totals.claude ? g.rows.reduce((f, r) => mergeFigures(f, r.claude), newFigures()) : null;
    const claudeHere = claudeFig && claudeFig.records > 0 ? claudeFig : null;
    const subtotal = addGroupTotal(
      SUBTOTAL,
      usageCells(credits, claudeHere),
      sum(g.rows, (x) => x.manual),
      sum(g.rows, (x) => x.actual),
      sum(g.rows, (x) => x.saved),
      sum(g.rows, (x) => x.adjManual),
      cocomoCell(gc),
      sum(g.rows, (x) => x.adjSaved),
    );
    body.push(subtotal);
    body.push(null);
    summary.push({
      intent: g.intent,
      label: g.label,
      cells: subtotal.cells,
      credits,
      claude: claudeHere,
      totalPico: kiroPico(credits, creditCost) + (claudeHere ? claudeHere.pico : 0n),
      manual: sum(g.rows, (x) => x.manual),
      actual: sum(g.rows, (x) => x.actual),
      saved: sum(g.rows, (x) => x.saved),
      adjManual: sum(g.rows, (x) => x.adjManual),
      cocomo: gc.n > 0 ? gc.sum : null,
      adjSaved: sum(g.rows, (x) => x.adjSaved),
      stages: g.rows.map((r) => ({ stage: r.stage, credits: r.credits, claude: r.claude ?? null })),
    });
  }
  const all = cocomoOf(groups.flatMap((g) => g.rows));
  const outsideClaude = totals.claude?.outside ?? null;
  const totalClaude = totals.claude && totals.claude.total.records > 0 ? totals.claude.total : null;
  const outsideRow = { intent: '', stage: OUTSIDE_ANY, cells: [...usageCells(totals.outside, outsideClaude), '', '', '', '', '', ''] };
  const totalRow = addGroupTotal('TOTAL', usageCells(totals.total, totalClaude), hours.total.manual, hours.total.actual, hours.total.saved, hours.total.adjManual, cocomoCell(all), hours.total.adjSaved);
  body.push(outsideRow, null);
  body.push(totalRow);
  const head = [...usageHead, LABELS.manual, LABELS.actual, LABELS.saved, LABELS.adjManual, LABELS.cocomo, LABELS.adjSaved];
  const footnote = hours.total.clampedCount > 0 ? '* multiplier limited to the 0.25 to 4.0 range.' : null;
  // `data` holds the plain numbers the page's charts and summary table are drawn from (FR1.1, FR2).
  const totalPico = kiroPico(totals.total, creditCost) + (totalClaude ? totalClaude.pico : 0n);
  const data = { intents: summary, outside: totals.outside, outsideRow, totalRow, tools, usageCount: usageHead.length, creditCost, claudeTotal: totalClaude, totalPico };
  return { head, body, footnote, notes: [DOLLAR_NOTE], data };
}

function formatWithHours(totals, rawHours, opts) {
  const { head, body, footnote, notes } = reportModel(totals, rawHours, opts);
  const rows = body.filter(Boolean);
  const w1 = Math.max('intent'.length, ...rows.map((r) => r.intent.length));
  const w2 = Math.max('stage'.length, OUTSIDE_ANY.length, SUBTOTAL.length, 'TOTAL'.length, ...totals.rows.map((r) => r.stage.length));
  const w = head.map((t, i) => Math.max(t.length, ...rows.map((r) => r.cells[i].length)));
  const line = (a, b, c) => `${a.padEnd(w1)}  ${b.padEnd(w2)}  ${c.map((x, i) => x.padStart(w[i])).join('  ')}`.trimEnd();
  const rule = line('-'.repeat(w1), '-'.repeat(w2), w.map((n) => '-'.repeat(n)));
  const out = [line('intent', 'stage', head), rule];
  for (const r of body) out.push(r === null ? rule : line(r.intent, r.stage, r.cells));
  if (footnote) out.push(footnote);
  for (const n of notes) out.push(n);
  return out.join('\n');
}

const FIGURES_CSS = [
  '.figures{display:flex;flex-wrap:wrap;gap:.5rem 2rem;margin:.5rem 0 1rem}',
  '.figures div{margin:0}',
  '.figures dt{font-size:.85rem;color:#595959}',
  '.figures dd{margin:0;font-size:2rem;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.2}',
  '.figures small{font-size:.9rem;font-weight:400;color:#595959}',
].join('\n');

/**
 * The HTML page for the report with hours (FR1.1, FR2): the headline and the counts line, a small
 * summary table (one row per intent, the outside-any-stage credits and the TOTAL), then the graphs:
 * credits per intent, hours per intent, saved hours per intent, and for each intent (in an open
 * `details`) its credits per stage and its timeline; then the footnote. The stage-by-stage table of
 * the text is not on the page (FR1.3). `model` comes from `reportModel`; `windows` maps an intent to its
 * audit windows (`parseStageWindows` with no `now`, as for the hours).
 * @param {{head:string[], body:(object|null)[], footnote:string|null, data:object}} model
 * @param {{headline:string, summary:string, windows?:Map<string,{stage:string,start:number,end:number}[]>}} lines
 */
export function reportHtml(model, { headline, cost = '', summary, windows = new Map(), explanation = '' }) {
  const d = model.data;
  const u = d.usageCount;
  let n = 0;
  const id = () => `chart-${++n}`;
  // Adjusted columns that repeat the plain ones (no adjustment applied) are left out; the page says so.
  const rowsCells = [...d.intents.map((g) => g.cells), d.totalRow.cells];
  const dupAdj = rowsCells.every((c) => c[u] === c[u + 3] && c[u + 2] === c[u + 5]);
  // indexes into the cells: the usage columns, then manual, actual, saved, adjusted manual, COCOMO, adjusted saved
  const usageIdx = Array.from({ length: u }, (_, i) => i);
  const keep = dupAdj ? [...usageIdx, u, u + 1, u + 2, u + 4] : [...usageIdx, u, u + 1, u + 2, u + 3, u + 4, u + 5];
  const pick = (cells) => keep.map((k) => cells[k]);
  const headCells = ['intent', ...keep.map((k) => model.head[k])];
  const tcol = (k) => keep.indexOf(k) + 1; // table column of figure k
  const colClass = headCells.map(() => '');
  colClass[tcol(u + 2)] = 'key';
  if (!dupAdj) colClass[tcol(u + 5)] = 'key';
  colClass[tcol(u + 4)] = 'ref';
  const table = renderTable({
    caption: 'Usage and estimated hours per intent',
    head: headCells,
    rows: [
      ...d.intents.map((g, i) => ({ cells: [g.label, ...pick(g.cells)], href: `#intent-${i + 1}` })),
      { cells: [OUTSIDE_ANY, ...pick(d.outsideRow.cells)], fixed: true },
      { cells: ['TOTAL', ...pick(d.totalRow.cells)], kind: 'total' },
    ],
    numeric: [false, ...keep.map(() => true)],
    rowHeaders: 1,
    colClass,
    negCols: dupAdj ? [tcol(u + 2)] : [tcol(u + 2), tcol(u + 5)],
    sortable: true,
  });
  const anyNeg = rowsCells.some((c) => /^-\d/.test(c[u + 2]) || /^-\d/.test(c[u + 5]));
  const tableNotes = [
    ...(dupAdj ? ['Adjusted hours equal the plain ones here, so the adjusted columns are left out.'] : []),
    ...(anyNeg ? ['\u25BC marks hours saved below zero: the work took longer than the manual estimate.'] : []),
    `${LABELS.cocomo} is a reference figure, shown in grey. Select a column heading to sort by it.`,
    ...(model.notes ?? []),
  ];
  const labels = d.intents.map((g) => g.label);
  const C = SERIES_COLOURS;
  const savedCell = d.totalRow.cells[u + 2];
  const adjSavedCell = d.totalRow.cells[u + 5];
  const fig = (value, unit, label) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}<small> ${escapeHtml(unit)}</small></dd></div>`;
  const figures = [
    '<dl class="figures">',
    fig(savedCell, LABELS.hours, 'Estimated hours saved'),
    ...(dupAdj ? [] : [fig(adjSavedCell, LABELS.hours, 'Adjusted hours saved')]),
    ...(d.tools.kiro ? [fig(d.totalRow.cells[0], 'credits', 'Kiro credits used')] : []),
    ...(d.tools.claude ? [fig(tokensText(d.claudeTotal), 'tokens', 'Claude Code tokens')] : []),
    fig(formatDollars(d.totalPico), 'dollars (est.)', 'Estimated cost'),
    '</dl>',
  ].join('\n');
  const usageCharts = [];
  if (d.tools.kiro) {
    usageCharts.push(
      barChart({
        id: id(),
        title: 'Kiro credits per intent',
        categories: [...labels, OUTSIDE_ANY],
        series: [{ key: 'credits', label: 'credits', colour: C.credits, values: [...d.intents.map((g) => g.credits), d.outside] }],
        unit: 'credits',
        decimals: 3,
      }),
    );
  }
  if (d.tools.claude) {
    usageCharts.push(
      barChart({
        id: id(),
        title: 'Claude Code tokens per intent',
        categories: labels,
        series: [{ key: 'tokens', label: 'tokens', colour: C.tokens, values: d.intents.map((g) => (g.claude ? freshTokens(g.claude) : null)) }],
        unit: 'tokens',
        decimals: 0,
        missingNote: true,
      }),
    );
  }
  usageCharts.push(
    barChart({
      id: id(),
      title: 'Estimated dollars per intent (est.)',
      categories: labels,
      series: [{ key: 'dollars', label: 'dollars (est.)', colour: C.dollars, values: d.intents.map((g) => picoToDollars(g.totalPico)) }],
      unit: 'dollars (est.)',
      decimals: 2,
    }),
  );
  const sections = [
    figures,
    table,
    ...tableNotes.map((t) => `<p class="note">${escapeHtml(t)}</p>`),
    '<h2 id="credits">Usage</h2>',
    ...usageCharts,
    '<h2 id="hours">Estimated hours</h2>',
    barChart({
      id: id(),
      title: 'Hours per intent: actual and the three manual estimates',
      categories: labels,
      series: [
        { key: 'actual', label: LABELS.actual, colour: C.actual, values: d.intents.map((g) => g.actual) },
        { key: 'manual', label: LABELS.manual, colour: C.manual, values: d.intents.map((g) => g.manual) },
        { key: 'adjManual', label: LABELS.adjManual, colour: C.adjManual, values: d.intents.map((g) => g.adjManual) },
        { key: 'cocomo', label: LABELS.cocomo, colour: C.cocomo, values: d.intents.map((g) => g.cocomo) },
      ],
      unit: LABELS.hours,
      missingNote: true,
    }),
    barChart({
      id: id(),
      title: 'Estimated hours saved per intent',
      categories: labels,
      series: [
        { key: 'saved', label: LABELS.saved, colour: C.saved, values: d.intents.map((g) => g.saved) },
        { key: 'adjSaved', label: LABELS.adjSaved, colour: C.adjSaved, values: d.intents.map((g) => g.adjSaved) },
      ],
      unit: LABELS.hours,
    }),
    '<h2 id="per-intent">Per intent</h2>',
  ];
  for (const [gi, g] of d.intents.entries()) {
    const staged = g.stages.filter((s) => s.credits > 0);
    const parts = [`<details id="intent-${gi + 1}">`, `<summary>${escapeHtml(g.label)}</summary>`];
    if (staged.length > 0) {
      parts.push(
        barChart({
          id: id(),
          title: `Credits per stage: ${g.intent}`,
          categories: staged.map((s) => s.stage),
          series: [{ key: 'credits', label: 'credits', colour: C.credits, values: staged.map((s) => s.credits) }],
          unit: 'credits',
          decimals: 3,
        }),
      );
    } else if (d.tools.kiro) parts.push('<p class="note">No stage of this intent has credits.</p>');
    if (d.tools.claude) {
      const tokened = g.stages.filter((s) => s.claude && freshTokens(s.claude) > 0);
      if (tokened.length > 0) {
        parts.push(
          barChart({
            id: id(),
            title: `Claude Code tokens per stage: ${g.intent}`,
            categories: tokened.map((s) => s.stage),
            series: [{ key: 'tokens', label: 'tokens', colour: C.tokens, values: tokened.map((s) => freshTokens(s.claude)) }],
            unit: 'tokens',
            decimals: 0,
          }),
        );
      } else parts.push('<p class="note">No stage of this intent has Claude Code tokens.</p>');
    }
    const ws = windows.get(g.intent) ?? [];
    const order = [];
    for (const w of ws) if (!order.includes(w.stage)) order.push(w.stage);
    if (order.length > 0) {
      parts.push(
        timelineChart({
          id: id(),
          title: `Timeline: ${g.intent}`,
          rows: order.map((stage) => ({ label: stage, segments: ws.filter((w) => w.stage === stage).map((w) => ({ start: w.start, end: w.end })) })),
        }),
      );
    }
    parts.push('</details>');
    sections.push(parts.join('\n'));
  }
  if (explanation) sections.push('<span id="explanation"></span>', explanation);
  return renderPage({
    title: 'Stage credits report',
    headline: [headline, ...(cost ? [cost] : []), summary],
    sections,
    notes: model.footnote ? [model.footnote] : [],
    nav: '<nav class="sections" aria-label="Report sections"><a href="#credits">Usage</a><a href="#hours">Estimated hours</a><a href="#per-intent">Per intent</a>' + (explanation ? '<a href="#explanation">How the hours are worked out</a>' : '') + '</nav>',
    css: `${CHART_CSS}\n${FIGURES_CSS}`,
    script: `${CHART_SCRIPT}\n${SORT_SCRIPT}`,
  });
}

/**
 * Plain text table: intent, stage, credits (3 decimals), then the outside line and the total.
 * With `hours` (from `computeHours`) the manual, actual and saved hour columns are added, with a
 * subtotal per intent and a total; the caller prints `hoursHeadline` above the table.
 */
export function formatIntentsReport(totals, hours, opts) {
  if (hours) return formatWithHours(totals, hours, opts);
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

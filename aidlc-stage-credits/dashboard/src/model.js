// Pure helpers of the dashboard: formatting, sorting, filtering and labels. No React, no browser
// objects, so the Node test runner can load this file (dashboard/test/model.test.mjs).

const NA = 'n/a';

const fixed = (n, d) => (typeof n === 'number' && Number.isFinite(n) ? n.toFixed(d) : NA);
/** A number with one, two or three decimals; anything that is not a number reads `n/a`. */
export const fmt1 = (n) => fixed(n, 1);
export const fmt2 = (n) => fixed(n, 2);
export const fmt3 = (n) => fixed(n, 3);

/** A readable name for an intent folder: `261219-react-dashboard` reads `React dashboard`. */
export function intentLabel(slug) {
  const words = String(slug)
    .replace(/^\d{6}-/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  if (words === '') return String(slug);
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const progressValue = (i) => (i.progress && i.progress.available ? i.progress.percent : -1);
const byName = (a, b) => {
  const x = intentLabel(a.intent).toLowerCase();
  const y = intentLabel(b.intent).toLowerCase();
  if (x !== y) return x < y ? -1 : 1;
  return a.intent < b.intent ? -1 : a.intent > b.intent ? 1 : 0;
};

/**
 * A sorted copy. `key` is `name`, `credits`, `saved` or `progress`; `dir` is `asc` or `desc`. An intent
 * with no progress sorts as below zero; a tie is broken by name (always ascending), so the order is stable.
 */
export function sortIntents(intents, key, dir = 'asc') {
  const value = {
    credits: (i) => i.credits,
    saved: (i) => i.saved,
    progress: progressValue,
  }[key];
  const sign = dir === 'desc' ? -1 : 1;
  return [...intents].sort((a, b) => {
    if (key === 'name' || !value) return sign * byName(a, b);
    const d = value(a) - value(b);
    return d !== 0 ? sign * d : byName(a, b);
  });
}

/** The intents whose name, readable name, scope or level contains the text (case does not matter). */
export function filterIntents(intents, text) {
  const q = String(text ?? '').trim().toLowerCase();
  if (q === '') return intents;
  return intents.filter((i) => [i.intent, intentLabel(i.intent), i.scope, i.level ?? ''].some((s) => String(s).toLowerCase().includes(q)));
}

/** `3 of 7 stages`, `complete`, or `progress not available`. */
export function progressLabel(progress) {
  if (!progress || !progress.available) return 'progress not available';
  if (progress.complete) return 'complete';
  return `${progress.done} of ${progress.total} stage${progress.total === 1 ? '' : 's'}`;
}

const STATE_WORDS = { done: 'done', current: 'in progress', planned: 'planned', unplanned: 'not in plan' };
/** The word for a stage state; a current stage may bring its own word (`awaiting approval`, `revising`). */
export function stateLabel(state, label) {
  if (state === 'current' && label) return label;
  return STATE_WORDS[state] ?? String(state);
}

/** The marks of a stage row: `no rate` (no hours rate for it) and `limited` (its multiplier was limited). */
export function stageMarks(stage) {
  const marks = [];
  if (stage.noRate) marks.push('no rate');
  if (stage.clamped) marks.push('limited');
  return marks;
}

const MIN_WIDTH = 0.8;

/**
 * The timeline of stage windows (ISO times, UTC): one row per stage in order of first start, each with
 * its bars as percentages of the whole span. A bar is never narrower than a hairline.
 * @returns {{start:string|null, end:string|null, rows:{stage:string, bars:{left:number,width:number,start:string,end:string,hours:number}[]}[]}}
 */
export function timelineBars(windows) {
  const ws = (windows ?? [])
    .map((w) => ({ stage: w.stage, start: Date.parse(w.start), end: Date.parse(w.end), s: w.start, e: w.end }))
    .filter((w) => Number.isFinite(w.start) && Number.isFinite(w.end));
  if (ws.length === 0) return { start: null, end: null, rows: [] };
  const min = Math.min(...ws.map((w) => w.start));
  const max = Math.max(...ws.map((w) => w.end));
  const span = Math.max(max - min, 1);
  const rows = [];
  for (const w of [...ws].sort((a, b) => a.start - b.start)) {
    let row = rows.find((r) => r.stage === w.stage);
    if (!row) rows.push((row = { stage: w.stage, bars: [] }));
    const left = ((w.start - min) / span) * 100;
    const width = Math.min(Math.max(((w.end - w.start) / span) * 100, MIN_WIDTH), 100 - left);
    row.bars.push({ left, width: Math.max(width, 0), start: w.s, end: w.e, hours: (w.end - w.start) / 3600000 });
  }
  return { start: new Date(min).toISOString(), end: new Date(max).toISOString(), rows };
}

/** An ISO time as `2026-12-19 10:59 UTC`. */
export function formatUtc(iso) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return NA;
  return `${new Date(t).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

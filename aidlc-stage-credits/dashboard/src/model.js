// Pure helpers of the dashboard: formatting, sorting, filtering, routing and labels. No React, no
// browser objects, so the Node test runner can load this file (dashboard/test/model.test.mjs).

const NA = 'n/a';
const isNum = (n) => typeof n === 'number' && Number.isFinite(n);

/**
 * The one number formatter: a fixed count of decimals and a thousands separator (en-US, so the same
 * text on every machine). Anything that is not a finite number reads `n/a`.
 */
export function formatNumber(n, decimals) {
  if (!isNum(n)) return NA;
  return n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}
export const fmt1 = (n) => formatNumber(n, 1);
export const fmt2 = (n) => formatNumber(n, 2);
export const fmt3 = (n) => formatNumber(n, 3);
/** Hours in cards and tiles: one decimal. */
export const fmtHours = fmt1;
/** An amount of money in a currency (en-US layout, so the same text on every machine); whole units from 1,000. */
export function fmtMoney(n, currency, minDigits) {
  if (!isNum(n)) return NA;
  const digits = minDigits ?? (Math.abs(n) >= 1000 ? 0 : 2);
  try {
    return n.toLocaleString('en-US', { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits });
  } catch {
    return `${formatNumber(n, digits)} ${currency}`;
  }
}
/** Credits in cards and tiles: whole numbers from 1,000, one decimal from 100, else two. Detail tables use `fmt3`. */
export function fmtCredits(n) {
  if (!isNum(n)) return NA;
  const a = Math.abs(n);
  return formatNumber(n, a >= 1000 ? 0 : a >= 100 ? 1 : 2);
}
/** A rounded hours figure for "about N hours": whole hours from 10, one decimal below. */
export const fmtAbout = (n) => (isNum(n) ? formatNumber(n, Math.abs(n) >= 10 ? 0 : 1) : NA);

// ---- Claude Code usage and dollars --------------------------------------------------------------

/**
 * Dollars from whole pico-dollars (text), rounded half up to the cent once, with a thousands separator.
 * The same rule as the report text, so the page and the report agree to the cent.
 */
export function fmtPico(pico) {
  if (pico === null || pico === undefined || !/^-?\d+$/.test(String(pico))) return NA;
  const v = BigInt(pico);
  const neg = v < 0n;
  const cents = ((neg ? -v : v) + 5000000000n) / 10000000000n;
  const whole = (cents / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${neg && cents > 0n ? '-' : ''}${whole}.${String(cents % 100n).padStart(2, '0')}`;
}
/** Tokens as a whole number with a thousands separator; `n/a` when the tool has no record. */
export const fmtTokens = (n) => (isNum(n) ? formatNumber(n, 0) : NA);

/** The count words beside a partial dollar figure: `2 records without a price, 1 incomplete`. */
export function partialNotes(x) {
  const parts = [];
  if (x.unpriced > 0) parts.push(`${x.unpriced} ${x.unpriced === 1 ? 'record' : 'records'} without a price`);
  if (x.incomplete > 0) parts.push(`${x.incomplete} incomplete`);
  return parts;
}
/** `partial (2 records without a price)` or an empty text (the word, not a colour, carries the meaning). */
export const partialLabel = (x) => (x.unpriced > 0 || x.incomplete > 0 ? `partial (${partialNotes(x).join(', ')})` : '');

/** Claude Code dollars of a row: `n/a` without records, `no price` when no record has one, else the dollars and the partial label. */
export function claudeDollarsText(x) {
  if (x.claudePico === null || x.claudePico === undefined) return NA;
  if (x.claudeRecords > 0 && x.unpriced === x.claudeRecords) return `no price (${x.unpriced} ${x.unpriced === 1 ? 'record' : 'records'})`;
  const label = partialLabel(x);
  return label ? `${fmtPico(x.claudePico)} ${label}` : fmtPico(x.claudePico);
}
/** Total dollars (Kiro credits at the credit cost plus Claude Code dollars), with `partial` when the Claude Code part is. */
export function totalDollarsText(x) {
  return x.partial ? `${fmtPico(x.totalPico)} partial` : fmtPico(x.totalPico);
}

/** A readable name for an intent folder: `261219-react-dashboard` reads `React dashboard`. */
export function intentLabel(slug) {
  const words = String(slug)
    .replace(/^\d{6}-/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  if (words === '') return String(slug);
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// ---- state of an intent -------------------------------------------------------------------------

/** Every stage planned for the intent is done. */
export const isComplete = (i) => Boolean(i.progress && i.progress.available && i.progress.complete);
/** A plan exists and not every stage is done. */
export const isInProgress = (i) => Boolean(i.progress && i.progress.available && !i.progress.complete);
/** The estimated hours saved are below zero. */
export const isNegative = (i) => isNum(i.saved) && i.saved < 0;

/** The counts of the attention strip. An intent may be both complete and negative. */
export function attentionCounts(intents) {
  return {
    all: intents.length,
    complete: intents.filter(isComplete).length,
    progress: intents.filter(isInProgress).length,
    negative: intents.filter(isNegative).length,
    noProgress: intents.filter((i) => !(i.progress && i.progress.available)).length,
  };
}

/** The state filters, in the order of the strip. `word` follows the count: "14 complete". */
export const STATE_FILTERS = [
  { id: 'all', word: 'intents', all: true },
  { id: 'complete', word: 'complete' },
  { id: 'progress', word: 'in progress' },
  { id: 'negative', word: 'negative hours' },
];

/** The intents in one state filter: `all`, `complete`, `progress` or `negative`. */
export function filterByState(intents, state) {
  const test = { complete: isComplete, progress: isInProgress, negative: isNegative }[state];
  return test ? intents.filter(test) : intents;
}

/** 0 for work in progress, 1 for negative hours, 2 for the rest. */
export const attentionRank = (i) => (isInProgress(i) ? 0 : isNegative(i) ? 1 : 2);

// ---- sorting and searching ----------------------------------------------------------------------

const progressValue = (i) => (i.progress && i.progress.available ? i.progress.percent : -1);
const byName = (a, b) => {
  const x = intentLabel(a.intent).toLowerCase();
  const y = intentLabel(b.intent).toLowerCase();
  if (x !== y) return x < y ? -1 : 1;
  return a.intent < b.intent ? -1 : a.intent > b.intent ? 1 : 0;
};

/**
 * A sorted copy. `key` is `attention` (in progress, then negative hours, then the rest by name), `name`,
 * `credits`, `saved` or `progress`; `dir` is `asc` or `desc`. An intent with no progress sorts as below
 * zero; a tie is broken by name (always ascending), so the order is stable.
 */
export function sortIntents(intents, key, dir = 'asc') {
  if (key === 'attention') {
    return [...intents].sort((a, b) => attentionRank(a) - attentionRank(b) || byName(a, b));
  }
  const value = {
    credits: (i) => i.credits,
    dollars: (i) => i.totalDollars,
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

/** The order choices of the list; the direction is part of the choice. */
export const SORT_OPTIONS = [
  { id: 'attention', key: 'attention', dir: 'asc', label: 'Needs attention first' },
  { id: 'name-asc', key: 'name', dir: 'asc', label: 'Name, A to Z' },
  { id: 'name-desc', key: 'name', dir: 'desc', label: 'Name, Z to A' },
  { id: 'saved-desc', key: 'saved', dir: 'desc', label: 'Hours saved, high to low' },
  { id: 'saved-asc', key: 'saved', dir: 'asc', label: 'Hours saved, low to high' },
  { id: 'credits-desc', key: 'credits', dir: 'desc', label: 'Credits, high to low' },
  { id: 'credits-asc', key: 'credits', dir: 'asc', label: 'Credits, low to high' },
  { id: 'dollars-desc', key: 'dollars', dir: 'desc', label: 'Total dollars (est.), high to low' },
  { id: 'dollars-asc', key: 'dollars', dir: 'asc', label: 'Total dollars (est.), low to high' },
  { id: 'progress-desc', key: 'progress', dir: 'desc', label: 'Progress, most done first' },
  { id: 'progress-asc', key: 'progress', dir: 'asc', label: 'Progress, least done first' },
];

/** What the list shows before the person touches a control. */
export const DEFAULT_CONTROLS = { query: '', state: 'all', sort: 'attention' };

/** The intents of a list, after the controls: search text, state filter and order. */
export function applyControls(intents, controls) {
  const c = { ...DEFAULT_CONTROLS, ...controls };
  const o = SORT_OPTIONS.find((s) => s.id === c.sort) ?? SORT_OPTIONS[0];
  return sortIntents(filterByState(filterIntents(intents, c.query), c.state), o.key, o.dir);
}

/** The intents whose name, readable name, scope or level contains the text (case does not matter). */
export function filterIntents(intents, text) {
  const q = String(text ?? '').trim().toLowerCase();
  if (q === '') return intents;
  return intents.filter((i) => [i.intent, intentLabel(i.intent), i.scope, i.level ?? ''].some((s) => String(s).toLowerCase().includes(q)));
}

// ---- progress and state words -------------------------------------------------------------------

/** `3 of 7 stages`, `complete`, or `progress not available`. */
export function progressLabel(progress) {
  if (!progress || !progress.available) return 'progress not available';
  if (progress.complete) return 'complete';
  return `${progress.done} of ${progress.total} stage${progress.total === 1 ? '' : 's'}`;
}

/** Why progress is missing. */
export const PROGRESS_REASON = 'no state file for this intent';

/** The one line of a complete intent: `Complete · 7 of 7 stages`; null for any other intent. */
export function completeLabel(intent) {
  if (!isComplete(intent)) return null;
  const { done, total } = intent.progress;
  return `Complete \u00b7 ${done} of ${total} stage${total === 1 ? '' : 's'}`;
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

/** What each stage mark means; shown as a legend under the stage table. */
export const STAGE_MARK_LEGEND = [
  { mark: 'no rate', text: 'the hours table has no rate for this stage, so it has no manual estimate' },
  { mark: 'limited', text: 'the stage multiplier was limited to the range 0.25 to 4.0' },
];

/** The tooltip of one mark. */
export function stageMarkTitle(mark, multiplier) {
  if (mark === 'limited') return `multiplier limited to the 0.25 to 4.0 range (${fmt2(multiplier)})`;
  return 'no hours rate for this stage';
}

// ---- the figures of a card ----------------------------------------------------------------------

/** The hours saved of a card: a figure, or a dash and "no estimate" when there is none. */
export function savedFigure(intent) {
  if (!isNum(intent.saved)) return { text: '\u2014', note: 'no estimate', estimated: false };
  return { text: `${fmtHours(intent.saved)} hours`, note: '', estimated: true };
}

/** `vs about 123 hours by hand`, or null when the manual estimate is missing. */
export function byHandLine(intent) {
  return isNum(intent.manual) ? `vs about ${fmtAbout(intent.manual)} hours by hand` : null;
}

/** Chip values for scope and complexity. The words "Scope:" and "Complexity:" are carried by the chip markup. */
export const scopeChip = (intent) => String(intent.scope);
export const levelChip = (intent) => String(intent.level ?? 'none');

/** The name of the theme button: it says what pressing it does, so it never repeats the current theme. */
export const themeToggleLabel = (theme) => (theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');

// ---- the hash route -----------------------------------------------------------------------------

/** The hash of an intent detail: `#intent=<slug>`. */
export const routeHash = (slug) => `#intent=${encodeURIComponent(slug)}`;

/** The slug in a hash, or null. A hash that is not `#intent=<slug>` (or cannot be decoded) gives null. */
export function parseRoute(hash) {
  const m = /^#intent=(.+)$/.exec(String(hash ?? ''));
  if (!m) return { intent: null };
  try {
    return { intent: decodeURIComponent(m[1]) };
  } catch {
    return { intent: null };
  }
}

/**
 * The view for a hash: `detail` for a known slug; `overview` otherwise, with `notFound` set to the
 * unknown slug when the hash named one.
 */
export function resolveRoute(hash, intents) {
  const { intent } = parseRoute(hash);
  if (intent === null) return { view: 'overview', intent: null, notFound: null };
  if (intents.some((i) => i.intent === intent)) return { view: 'detail', intent, notFound: null };
  return { view: 'overview', intent: null, notFound: intent };
}

// ---- timeline -----------------------------------------------------------------------------------

const MIN_WIDTH = 0.8;

/**
 * The timeline of stage windows (ISO times, UTC): one row per stage in order of first start, each with
 * its bars as percentages of the whole span and the hours of all its bars. A bar is never narrower than a hairline.
 * @returns {{start:string|null, end:string|null, rows:{stage:string, hours:number, bars:{left:number,width:number,start:string,end:string,hours:number}[]}[]}}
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
    if (!row) rows.push((row = { stage: w.stage, hours: 0, bars: [] }));
    const left = ((w.start - min) / span) * 100;
    const width = Math.min(Math.max(((w.end - w.start) / span) * 100, MIN_WIDTH), 100 - left);
    const hours = (w.end - w.start) / 3600000;
    row.hours += hours;
    row.bars.push({ left, width: Math.max(width, 0), start: w.s, end: w.e, hours });
  }
  return { start: new Date(min).toISOString(), end: new Date(max).toISOString(), rows };
}

/** An ISO time as `2026-12-19 10:59 UTC`. */
export function formatUtc(iso) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return NA;
  return `${new Date(t).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

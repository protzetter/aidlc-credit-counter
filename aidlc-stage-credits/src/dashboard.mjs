// The dashboard page: the data of the report as plain JSON, and the HTML page that holds that data
// together with the built React app (`dashboard/dist/app.js` and `app.css`). No file is written here
// and the page has no date or time of its own, so the same input gives the same bytes (NFR7).
import { readFileSync } from 'node:fs';
import { parseStageWindows } from './lib.mjs';
import { DEFAULT_CREDIT_COST } from './rates.mjs';
import { PRICES_AS_OF, kiroPico, picoToDollars } from './prices.mjs';
import { cacheReadShare, freshTokens, isPartial, mergeFigures, modelList, newFigures } from './claude.mjs';

export const PAGE_TITLE = 'AI-DLC Project Dashboard';

const sum = (rows, f) => rows.reduce((s, r) => s + f(r), 0);
const isoOf = (ms) => new Date(ms).toISOString();

/**
 * The usage fields of one row, intent or the whole project (BR5.1): Kiro credits stay as they are;
 * Claude Code tokens and dollars are null when the tool has no record there (n/a, never 0); the total is
 * Kiro credits at the credit cost plus the Claude Code dollars. Dollars are plain numbers for sorting and
 * charts, and whole pico-dollars as text (`*Pico`) for the exact figure the app writes.
 */
function usageFields(fig, credits, creditCost) {
  const total = kiroPico(credits, creditCost) + (fig ? fig.pico : 0n);
  return {
    tokens: fig ? freshTokens(fig) : null,
    cacheReadTokens: fig ? fig.tokens.cacheRead : null,
    cacheReadShare: cacheReadShare(fig),
    claudeRecords: fig ? fig.records : 0,
    claudePico: fig ? String(fig.pico) : null,
    claudeDollars: fig ? picoToDollars(fig.pico) : null,
    totalPico: String(total),
    totalDollars: picoToDollars(total),
    unpriced: fig ? fig.unpriced : 0,
    incomplete: fig ? fig.incomplete : 0,
    partial: isPartial(fig),
  };
}

/** The models of a Claude Code figure as plain data: `{model, records, tokens, pico, dollars, unpriced, incomplete}`. */
function modelsOf(fig) {
  return fig ? modelList(fig).map((m) => ({ ...m, dollars: picoToDollars(BigInt(m.pico)) })) : [];
}

/** Last audit event per stage: a stage whose last event is a start is still running. */
function openStages(text) {
  const re = /\*\*Event\*\*:\s*(STAGE_STARTED|STAGE_COMPLETED|STAGE_SKIPPED)\s*\n\*\*Stage\*\*:\s*(\S+)/g;
  const last = new Map();
  let m;
  while ((m = re.exec(text)) !== null) last.set(m[2], m[1]);
  return new Set([...last].filter(([, ev]) => ev === 'STAGE_STARTED').map(([s]) => s));
}

const stageFigures = (r) => ({
  actual: r.actual,
  manual: r.manual,
  noRate: Boolean(r.noRate),
  saved: r.saved,
  multiplier: r.multiplier ?? 1,
  clamped: Boolean(r.clamped),
  adjManual: r.adjManual ?? r.manual,
  adjSaved: r.adjSaved ?? r.saved,
  cocomo: typeof r.cocomo === 'number' ? r.cocomo : null,
});

/**
 * The data the page embeds. All numbers are plain numbers (the app formats them); times are ISO strings.
 *
 * Shape: `{version:2, tool:{name,version}, snapshot, headline, costLine, summary, tools:{kiro,claude}, pricesAsOf,
 *   money:{currency, hourlyRate|null, creditCost, creditCostIsDefault, saved|null, creditsCost, totalPico, totalDollars},
 *   totals:{credits, outside, <usage fields>, manual, actual, saved, adjManual, adjSaved, cocomo|null, intents,
 *     sessions|null, creditRecords|null, claudeRecordCount|null},   (sessions and creditRecords: counts of what was read; the app shows them in a tile note)
 *   intents:[{intent, scope, level|null, credits, <usage fields>, manual, actual, saved, adjManual, adjSaved, cocomo|null,
 *     progress, stages:[{stage, state:'done'|'current'|'planned'|'unplanned', credits, <usage fields>, models,
 *       actual, manual, noRate, saved, multiplier, clamped, adjManual, adjSaved, cocomo|null}], windows:[{stage,start,end}]}],
 *   outside, explanationHtml}`.
 * Usage fields (BR5.1): `tokens` (null = the tool has no record, n/a), `claudeRecords`, `claudePico` (null or whole
 * pico-dollars as text), `claudeDollars` (null or a number), `totalPico` and `totalDollars` (Kiro credits times the
 * credit cost plus the Claude Code dollars), `unpriced`, `incomplete`, `partial`. `models` is the stage's Claude Code
 * models: `{model, records, tokens, pico, dollars, unpriced, incomplete}`.
 * `progress` is `{available:false}` or `{available:true, planned, done, total, percent, current, complete}`.
 * The stages of an intent are its planned stages (in plan order) followed by the stages that have audit
 * windows or credits and are not planned (state `unplanned`; with no plan at all the state is derived:
 * an open window is `current`, any other `done`).
 *
 * @param {{totals:object, hours:object, audits:{intent:string,text:string}[], scopes:Map<string,string>,
 *   levels:Map<string,string|null>, progress:Map<string,object>, headline:string, summary:string,
 *   explanation?:string, description?:string, money?:{hourlyRate:number,currency:string}|null, toolVersion:string, sessions?:number|null, creditRecords?:number|null}} input
 */
export function buildDashboardData({ totals, hours, audits, scopes, levels, progress, headline, costLine = '', summary, explanation = '', description = '', money = null, toolVersion, sessions = null, creditRecords = null, claudeRecords = null, tools = null }) {
  let newest = 0;
  const creditCost = money?.creditCost ?? DEFAULT_CREDIT_COST;
  const toolsIn = tools ?? totals.tools ?? { kiro: true, claude: false };
  const intents = audits.map((a) => {
    const windows = parseStageWindows(a.text);
    for (const w of windows) if (w.end > newest) newest = w.end;
    const rows = hours.rows.filter((r) => r.intent === a.intent);
    const creditOf = new Map(totals.rows.filter((r) => r.intent === a.intent).map((r) => [r.stage, r.credits]));
    const claudeOf = new Map(totals.rows.filter((r) => r.intent === a.intent && r.claude).map((r) => [r.stage, r.claude]));
    const prog = progress.get(a.intent) ?? { available: false };
    const open = openStages(a.text);
    const order = prog.available ? prog.planned.map((p) => p.stage) : [];
    const known = new Set([...creditOf.keys(), ...rows.map((r) => r.stage), ...windows.map((w) => w.stage)]);
    for (const s of known) if (!order.includes(s)) order.push(s);
    const plannedState = new Map(prog.available ? prog.planned.map((p) => [p.stage, p.state]) : []);
    const stages = order.map((stage) => {
      const r = rows.find((x) => x.stage === stage);
      const state = plannedState.get(stage) ?? (prog.available ? 'unplanned' : open.has(stage) ? 'current' : 'done');
      const fig = claudeOf.get(stage) ?? null;
      return {
        stage,
        state,
        credits: creditOf.get(stage) ?? 0,
        ...usageFields(fig, creditOf.get(stage) ?? 0, creditCost),
        models: modelsOf(fig),
        ...(r ? stageFigures(r) : { actual: 0, manual: 0, noRate: false, saved: 0, multiplier: 1, clamped: false, adjManual: 0, adjSaved: 0, cocomo: null }),
      };
    });
    const withCocomo = rows.filter((r) => typeof r.cocomo === 'number');
    const intentCredits = sum([...creditOf], ([, c]) => c);
    const intentFig = [...claudeOf.values()].reduce((f, x) => mergeFigures(f, x), newFigures());
    const intentClaude = intentFig.records > 0 ? intentFig : null;
    return {
      intent: a.intent,
      scope: scopes.get(a.intent) ?? rows[0]?.scope ?? 'default',
      level: levels.get(a.intent) ?? rows[0]?.level ?? null,
      credits: intentCredits,
      ...usageFields(intentClaude, intentCredits, creditCost),
      manual: sum(rows, (r) => r.manual),
      actual: sum(rows, (r) => r.actual),
      saved: sum(rows, (r) => r.saved),
      adjManual: sum(rows, (r) => r.adjManual ?? r.manual),
      adjSaved: sum(rows, (r) => r.adjSaved ?? r.saved),
      cocomo: withCocomo.length > 0 ? sum(withCocomo, (r) => r.cocomo) : null,
      progress: prog,
      stages,
      windows: windows.map((w) => ({ stage: w.stage, start: isoOf(w.start), end: isoOf(w.end) })),
    };
  });
  const t = hours.total;
  const allClaude = totals.claude && totals.claude.total.records > 0 ? totals.claude.total : null;
  const projectUsage = usageFields(allClaude, totals.total, creditCost);
  return {
    version: 2,
    tool: { name: 'aidlc-stage-credits', version: toolVersion },
    snapshot: newest > 0 ? isoOf(newest) : null,
    description,
    tools: { kiro: Boolean(toolsIn.kiro), claude: Boolean(toolsIn.claude) },
    money: {
      currency: money?.currency ?? 'USD',
      hourlyRate: money?.hourlyRate ?? null,
      creditCost,
      creditCostIsDefault: money?.creditCost === undefined || money.creditCost === DEFAULT_CREDIT_COST,
      saved: money?.hourlyRate ? hours.total.saved * money.hourlyRate : null,
      creditsCost: totals.total * creditCost,
      totalPico: projectUsage.totalPico,
      totalDollars: projectUsage.totalDollars,
    },
    pricesAsOf: PRICES_AS_OF,
    headline,
    costLine,
    summary,
    totals: {
      credits: totals.total,
      outside: totals.outside,
      ...projectUsage,
      manual: t.manual,
      actual: t.actual,
      saved: t.saved,
      adjManual: t.adjManual ?? t.manual,
      adjSaved: t.adjSaved ?? t.saved,
      cocomo: hours.rows.some((r) => typeof r.cocomo === 'number') ? t.cocomo : null,
      intents: intents.length,
      sessions,
      creditRecords,
      claudeRecordCount: claudeRecords,
    },
    intents,
    outside: totals.outside,
    explanationHtml: explanation,
  };
}

/** JSON text that is safe inside a `<script type="application/json">` block (NFR6). */
export function embedJson(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

const safeScript = (js) => js.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const safeStyle = (css) => css.replace(/<\/style/gi, '<\\/style').replace(/<!--/g, '<\\!--');

/** The whole page: the css, an empty `root`, the data block and the script. No other content. */
export function dashboardPage(data, { js, css }) {
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${PAGE_TITLE}</title>`,
    `<style>${safeStyle(css)}</style>`,
    '</head>',
    '<body>',
    '<div id="root"></div>',
    `<script id="dashboard-data" type="application/json">${embedJson(data)}</script>`,
    `<script>${safeScript(js)}</script>`,
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

const REBUILD = 'run `npm install --prefix aidlc-stage-credits/dashboard` and `npm run build --prefix aidlc-stage-credits/dashboard`';

/** Read the built app. @returns {{js:string, css:string}|{error:string}} */
export function readBundle() {
  const out = {};
  for (const [key, name] of [['js', 'app.js'], ['css', 'app.css']]) {
    const url = new URL(`../dashboard/dist/${name}`, import.meta.url);
    try {
      out[key] = readFileSync(url, 'utf8');
    } catch {
      return { error: `The dashboard app is not built: dashboard/dist/${name} is missing. To build it, ${REBUILD}.` };
    }
    if (out[key].trim() === '') return { error: `The dashboard app is not built: dashboard/dist/${name} is empty. To build it, ${REBUILD}.` };
  }
  return out;
}

// Manual-hours rates: built-in defaults, the rates file, and the per-stage fallback chain.
// Hours only: no names, no credits (NFR5). Reading a file is the only file access here.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DEFAULT_LIMITS } from './complexity.mjs';
import { DEFAULT_COCOMO, parseCocomo } from './cocomo.mjs';
import { BUILT_IN_PRICES, mergePrices, parsePrices } from './prices.mjs';

/** Name of the scope used for an intent without a scope, and as the last fallback. */
export const DEFAULT_SCOPE = 'default';

/** Project rates file, relative to the project root. */
export const PROJECT_RATES_FILE = join('aidlc', 'stage-credits-rates.json');

// Appendix A of the requirements: stage, then hours for express, poc, refactor, default.
const TABLE = [
  ['workspace-scaffold', 0, 0, 0, 0],
  ['workspace-detection', 0, 0, 0, 0],
  ['state-init', 0, 0, 0, 0],
  ['intent-capture', 1, 1, 1, 2],
  ['market-research', 2, 1, 2, 4],
  ['feasibility', 2, 1, 2, 4],
  ['scope-definition', 1, 1, 2, 3],
  ['team-formation', 0.5, 0.5, 1, 1],
  ['rough-mockups', 2, 1, 2, 4],
  ['approval-handoff', 0.5, 0.5, 0.5, 1],
  ['reverse-engineering', 4, 2, 6, 6],
  ['practices-discovery', 2, 1, 2, 3],
  ['requirements-analysis', 4, 2, 4, 8],
  ['user-stories', 3, 1.5, 3, 6],
  ['refined-mockups', 4, 2, 4, 8],
  ['domain-design', 4, 2, 4, 8],
  ['units-generation', 2, 1, 2, 4],
  ['contract-design', 3, 1.5, 3, 6],
  ['delivery-planning', 2, 1, 2, 4],
  ['functional-design', 4, 2, 4, 8],
  ['nfr-requirements', 2, 1, 2, 4],
  ['nfr-design', 2, 1, 2, 4],
  ['infrastructure-design', 3, 1.5, 3, 6],
  ['code-generation', 89.6, 44.8, 89.6, 134.4],
  ['build-and-test', 6, 3, 6, 10],
  ['ci-pipeline', 4, 2, 4, 6],
  ['deployment-pipeline', 4, 2, 4, 6],
  ['environment-provisioning', 4, 2, 4, 8],
  ['deployment-execution', 11.2, 5.6, 11.2, 22.4],
  ['observability-setup', 4, 2, 4, 8],
  ['incident-response', 3, 1.5, 3, 6],
  ['performance-validation', 4, 2, 4, 8],
  ['feedback-optimization', 2, 1, 2, 4],
];

/** The stages of the AI-DLC stage graph, in order. */
export const STAGES = TABLE.map((r) => r[0]);

// Closing line of Appendix A: the scope default for a stage that is not listed.
const SCOPE_DEFAULTS = { express: 3, poc: 1.5, refactor: 3, default: 6 };
const SCOPE_COLUMN = { express: 1, poc: 2, refactor: 3, default: 4 };

/** Complexity levels, smallest first. `medium` is a scope's own `default` and `stages`. */
export const LEVELS = ['small', 'medium', 'large'];

// Built-in small and large hours: half and double of the scope's medium hours (0 stays 0).
function scaled(stages, def, factor) {
  const out = {};
  for (const stage of Object.keys(stages)) out[stage] = stages[stage] * factor;
  return { default: def * factor, stages: out };
}

function buildDefaults() {
  const out = {};
  for (const scope of Object.keys(SCOPE_COLUMN)) {
    const stages = {};
    for (const row of TABLE) stages[row[0]] = row[SCOPE_COLUMN[scope]];
    out[scope] = {
      default: SCOPE_DEFAULTS[scope],
      stages,
      levels: { small: scaled(stages, SCOPE_DEFAULTS[scope], 0.5), large: scaled(stages, SCOPE_DEFAULTS[scope], 2) },
    };
  }
  return out;
}

/** Built-in rates for the scopes poc, refactor, express and default. */
export const BUILT_IN_RATES = buildDefaults();

const isHours = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const isObject = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);

// Check one `default` and `stages` pair; `where` names the place for the error message.
function parseTable(entry, label, where, allowed) {
  for (const k of Object.keys(entry)) {
    if (!allowed.includes(k)) return { error: `Rates file ${label}: ${where} has unknown field "${k}".` };
  }
  const clean = {};
  if (entry.default !== undefined) {
    if (!isHours(entry.default)) {
      return { error: `Rates file ${label}: ${where} default must be a number of zero or more.` };
    }
    clean.default = entry.default;
  }
  if (entry.stages !== undefined) {
    if (!isObject(entry.stages)) return { error: `Rates file ${label}: ${where} stages must be an object.` };
    clean.stages = {};
    for (const stage of Object.keys(entry.stages)) {
      if (!isHours(entry.stages[stage])) {
        return { error: `Rates file ${label}: ${where}, stage "${stage}" must be a number of zero or more.` };
      }
      clean.stages[stage] = entry.stages[stage];
    }
  }
  return { clean };
}

function parseLimits(c, label) {
  if (!isObject(c)) return { error: `Rates file ${label}: complexity must be an object with small_max and medium_max.` };
  for (const k of Object.keys(c)) {
    if (k !== 'small_max' && k !== 'medium_max') return { error: `Rates file ${label}: complexity has unknown field "${k}".` };
  }
  for (const k of ['small_max', 'medium_max']) {
    if (!isHours(c[k])) return { error: `Rates file ${label}: complexity ${k} must be a number of zero or more.` };
  }
  if (!(c.small_max < c.medium_max)) {
    return { error: `Rates file ${label}: complexity small_max must be lower than medium_max.` };
  }
  return { limits: { small_max: c.small_max, medium_max: c.medium_max } };
}

/**
 * Check rates text. Returns {rates, limits} (limits only when the file has a `complexity` object)
 * or {error} with the file, the scope, the level and the stage named. `complexity` is reserved:
 * it is not a scope.
 * @returns {{rates:object, limits?:{small_max:number,medium_max:number}}|{error:string}}
 */
export function parseRates(text, label) {
  let obj;
  try {
    obj = JSON.parse(String(text).replace(/^\uFEFF/, ''));
  } catch {
    return { error: `Rates file ${label} is not valid JSON.` };
  }
  if (!isObject(obj)) return { error: `Rates file ${label} must hold an object with one entry per scope.` };
  const rates = {};
  let limits;
  let assistant;
  let cocomo;
  let money;
  let prices;
  for (const scope of Object.keys(obj)) {
    const entry = obj[scope];
    if (scope === 'prices') {
      const p = parsePrices(entry, label);
      if (p.error) return p;
      prices = p.prices;
      continue;
    }
    if (scope === 'money') {
      const m = parseMoney(entry, label);
      if (m.error) return m;
      money = m.money;
      continue;
    }
    if (scope === 'cocomo') {
      const c = parseCocomo(entry, label);
      if (c.error) return c;
      cocomo = c.settings;
      continue;
    }
    if (scope === 'assistant') {
      const a = parseAssistant(entry, label);
      if (a.error) return a;
      assistant = a.assistant;
      continue;
    }
    if (scope === 'complexity') {
      const l = parseLimits(entry, label);
      if (l.error) return l;
      limits = l.limits;
      continue;
    }
    if (!isObject(entry)) return { error: `Rates file ${label}: scope "${scope}" must be an object.` };
    const t = parseTable(entry, label, `scope "${scope}"`, ['default', 'stages', 'levels']);
    if (t.error) return t;
    const clean = t.clean;
    if (entry.levels !== undefined) {
      if (!isObject(entry.levels)) return { error: `Rates file ${label}: scope "${scope}" levels must be an object.` };
      clean.levels = {};
      for (const level of Object.keys(entry.levels)) {
        if (level === 'medium') {
          return {
            error: `Rates file ${label}: scope "${scope}", level "medium" is not allowed in levels; medium is the scope's own default and stages.`,
          };
        }
        if (!LEVELS.includes(level)) return { error: `Rates file ${label}: scope "${scope}" has unknown level "${level}".` };
        const lv = entry.levels[level];
        if (!isObject(lv)) return { error: `Rates file ${label}: scope "${scope}", level "${level}" must be an object.` };
        const lt = parseTable(lv, label, `scope "${scope}", level "${level}"`, ['default', 'stages']);
        if (lt.error) return lt;
        clean.levels[level] = lt.clean;
      }
    }
    rates[scope] = clean;
  }
  const result = limits ? { rates, limits } : { rates };
  if (assistant !== undefined) result.assistant = assistant;
  if (cocomo !== undefined) result.cocomo = cocomo;
  if (money !== undefined) result.money = money;
  if (prices !== undefined) result.prices = prices;
  return result;
}

/** Kiro Power plan: 200 US dollars for 10,000 credits a month, so 0.02 US dollars per credit. */
export const DEFAULT_CREDIT_COST = 0.02;
// Check the optional `money` entry: the cost of one hour of manual work (`hourly_rate`) and of one Kiro
// credit (`credit_cost`, default the Kiro Power plan rate), in one currency.
function parseMoney(m, label) {
  if (!isObject(m)) return { error: `Rates file ${label}: money must be an object with hourly_rate, credit_cost and currency.` };
  for (const k of Object.keys(m)) {
    if (!['hourly_rate', 'credit_cost', 'currency'].includes(k)) return { error: `Rates file ${label}: money has unknown field "${k}".` };
  }
  for (const k of ['hourly_rate', 'credit_cost']) {
    if (m[k] !== undefined && (typeof m[k] !== 'number' || !Number.isFinite(m[k]) || m[k] <= 0)) {
      return { error: `Rates file ${label}: money.${k} must be a number above zero.` };
    }
  }
  const currency = m.currency === undefined ? 'USD' : m.currency;
  if (typeof currency !== 'string' || !/^[A-Za-z]{3}$/.test(currency)) {
    return { error: `Rates file ${label}: money.currency must be a three-letter currency code such as USD or EUR.` };
  }
  return { money: { hourlyRate: m.hourly_rate ?? null, creditCost: m.credit_cost ?? DEFAULT_CREDIT_COST, currency: currency.toUpperCase() } };
}
// Check the optional `assistant` entry: a non-empty text, or a non-empty list of non-empty text.
function parseAssistant(a, label) {
  const ok = (s) => typeof s === 'string' && s.trim() !== '';
  if (ok(a)) return { assistant: a.trim() };
  if (Array.isArray(a) && a.length > 0 && a.every(ok)) return { assistant: a.map((s) => s.trim()) };
  return { error: `Rates file ${label}: assistant must be a command as text or a non-empty list of text.` };
}

function readRatesFile(path, label) {
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    return { error: `Rates file ${label} cannot be read.` };
  }
  return parseRates(text, label);
}

// Carry the optional `assistant` and `cocomo` entries of the rates file into the loaded result. A file
// that holds only those sets them and nothing else, so the built-in rates stay in effect. `cocomo` is
// always present: the file's block, else the published defaults.
const withAssistant = (loaded, parsed, kind) => {
  const hasOptional = parsed.assistant !== undefined || parsed.cocomo !== undefined || parsed.money !== undefined || parsed.prices !== undefined;
  const onlyOptional = hasOptional && Object.keys(parsed.rates).length === 0 && parsed.limits === undefined;
  const out = {
    ...loaded,
    ...(onlyOptional ? { rates: BUILT_IN_RATES } : {}),
    cocomo: parsed.cocomo ?? DEFAULT_COCOMO,
    money: parsed.money ?? null,
    prices: mergePrices(BUILT_IN_PRICES, parsed.prices),
    pricesFromFile: parsed.prices !== undefined,
    kind,
    builtInHours: onlyOptional,
  };
  if (parsed.assistant !== undefined) out.assistant = parsed.assistant;
  return out;
};

/**
 * The rates in effect: `ratesFile` (replaces everything), else the project file when it exists
 * (replaces the built-ins), else the built-ins. `assistant` is the file's optional assistant command.
 * @returns {{rates:object, source:string, assistant?:string|string[]}|{error:string}}
 */
export function loadRates({ projectDir, ratesFile }) {
  if (ratesFile !== undefined) {
    const base = projectDir === undefined ? process.cwd() : projectDir;
    const r = readRatesFile(resolve(base, ratesFile), ratesFile);
    return r.error ? r : withAssistant({ rates: r.rates, source: ratesFile, limits: r.limits ?? DEFAULT_LIMITS }, r, 'flag');
  }
  if (projectDir !== undefined) {
    const path = join(projectDir, PROJECT_RATES_FILE);
    let exists = true;
    try {
      readFileSync(path);
    } catch (err) {
      if (err && err.code === 'ENOENT') exists = false;
    }
    if (exists) {
      const r = readRatesFile(path, PROJECT_RATES_FILE);
      return r.error ? r : withAssistant({ rates: r.rates, source: PROJECT_RATES_FILE, limits: r.limits ?? DEFAULT_LIMITS }, r, 'project');
    }
  }
  return { rates: BUILT_IN_RATES, source: 'built-in', limits: DEFAULT_LIMITS, cocomo: DEFAULT_COCOMO, prices: BUILT_IN_PRICES, pricesFromFile: false, kind: 'built-in', builtInHours: true };
}

/** The number of stages and the scope names of the built-in table, counted from the table itself. */
export function builtInCounts() {
  return { stages: STAGES.length, scopes: Object.keys(BUILT_IN_RATES) };
}

// True when the hours of a stage come from the stage's own figure in the scope (or its level), not from
// a `default` figure (a level or scope `default`, or the `default` scope).
function ownFigure(rates, scope, stage, level) {
  const lv = level && level !== 'medium' ? rates[scope]?.levels?.[level] : undefined;
  if (lv && lv.stages && typeof lv.stages[stage] === 'number') return true;
  if (lv && typeof lv.default === 'number') return false;
  const e = rates[scope];
  return Boolean(e && e.stages && typeof e.stages[stage] === 'number');
}

/**
 * The hours table in effect for one scope: every stage of `STAGES` with its small, medium and large
 * hours, resolved with `resolveHours` (the same chain the report uses). `fromDefault` marks a value that
 * comes from a `default` figure and not from the stage's own entry. A stage with 0 hours at every level
 * is listed in `zeroStages`, not in `rows`; `noRateStages` are the zero stages that no entry covers.
 * A scope without an entry (`entryExists` false) shows the table of the `default` scope it falls back to.
 * Pure: reads only its arguments.
 * @returns {{scope:string, entryExists:boolean,
 *   rows:{stage:string, small:number, medium:number, large:number, fromDefault:{small:boolean,medium:boolean,large:boolean}}[],
 *   zeroStages:string[], noRateStages:string[]}}
 */
export function hoursTable(rates, scope) {
  const rows = [];
  const zeroStages = [];
  const noRateStages = [];
  for (const stage of STAGES) {
    const row = { stage, fromDefault: {} };
    let noRate = true;
    for (const level of LEVELS) {
      const r = resolveHours(rates, scope, stage, level);
      row[level] = r.hours;
      row.fromDefault[level] = !ownFigure(rates, scope, stage, level);
      if (!r.noRate) noRate = false;
    }
    if (LEVELS.every((l) => row[l] === 0)) {
      zeroStages.push(stage);
      if (noRate) noRateStages.push(stage);
    } else rows.push(row);
  }
  return { scope, entryExists: Boolean(rates[scope]), rows, zeroStages, noRateStages };
}

/**
 * Manual hours for a stage. With a level: the scope's level `stages` value, else the level's
 * `default`, else the medium chain. Without a level (or `medium`) the medium chain: scope stage
 * value, scope default, `default` scope stage value, `default` scope default, else 0 with noRate.
 * @returns {{hours:number, noRate:boolean}}
 */
export function resolveHours(rates, scope, stage, level) {
  const lv = level && level !== 'medium' ? rates[scope]?.levels?.[level] : undefined;
  if (lv) {
    if (lv.stages && typeof lv.stages[stage] === 'number') return { hours: lv.stages[stage], noRate: false };
    if (typeof lv.default === 'number') return { hours: lv.default, noRate: false };
  }
  for (const s of [scope, DEFAULT_SCOPE]) {
    const e = rates[s];
    if (!e) continue;
    if (e.stages && typeof e.stages[stage] === 'number') return { hours: e.stages[stage], noRate: false };
    if (typeof e.default === 'number') return { hours: e.default, noRate: false };
  }
  return { hours: 0, noRate: true };
}

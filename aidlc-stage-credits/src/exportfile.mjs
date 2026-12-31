// Export file: build, write (JSON or CSV), read back and check. Pure text in, text out; no file access.
import { OUTSIDE } from './lib.mjs';
import { freshTokens, modelList } from './claude.mjs';
import { PRICES_AS_OF } from './prices.mjs';
import { DEFAULT_CREDIT_COST } from './rates.mjs';

/** The export format version this tool writes and reads. */
export const FORMAT_VERSION = 6;

/** Multiplier range of a v4 export (FR3.1); the same limits the adjustments use. */
const MULTIPLIER_RANGE = [0.25, 4];

const COMPLEXITY_VALUES = ['', 'small', 'medium', 'large'];

/** CSV header row of the v1 format, still readable. */
export const CSV_COLUMNS_V1 = [
  'format_version',
  'tool_version',
  'person',
  'intent',
  'exported_at',
  'kind',
  'stage',
  'credits',
];

/** CSV header row of the v2 format, still readable: adds the scope and the elapsed hours. */
export const CSV_COLUMNS_V2 = [
  'format_version',
  'tool_version',
  'person',
  'intent',
  'scope',
  'exported_at',
  'kind',
  'stage',
  'credits',
  'elapsed_hours',
];

/** CSV header row of the v3 format, still readable: adds the complexity level after the scope. */
export const CSV_COLUMNS_V3 = [
  'format_version',
  'tool_version',
  'person',
  'intent',
  'scope',
  'complexity',
  'exported_at',
  'kind',
  'stage',
  'credits',
  'elapsed_hours',
];

/** CSV header row of the v4 format, still readable: adds the per-stage multiplier as the last column. */
export const CSV_COLUMNS_V4 = [...CSV_COLUMNS_V3, 'multiplier'];

/** CSV header row of the v5 format, still readable: adds the per-stage COCOMO II hours (empty for a stage with none) as the last column. */
export const CSV_COLUMNS_V5 = [...CSV_COLUMNS_V4, 'cocomo_hours'];

/**
 * CSV header row (BR4.2): v6 adds the credit cost and the price table's as-of date (the same on every row)
 * and the Claude Code figures of the row (empty for a row with no Claude Code record). Dollars are whole
 * pico-dollars (1e-12 dollars) as an integer text, so a sum never loses a cent. The per-model figures are
 * in the JSON form only.
 */
export const CSV_COLUMNS = [
  ...CSV_COLUMNS_V5,
  'credit_cost',
  'prices_as_of',
  'claude_tokens',
  'claude_cache_read_tokens',
  'claude_pico_dollars',
  'claude_unpriced_records',
  'claude_incomplete_records',
];

/** The Claude Code figures of one row as exported, or null when the tool has no record there. */
function exportClaude(fig, withModels = true) {
  if (!fig || fig.records === 0) return null;
  const out = {
    tokens: freshTokens(fig),
    cache_read_tokens: fig.tokens.cacheRead,
    pico_dollars: String(fig.pico),
    unpriced_records: fig.unpriced,
    incomplete_records: fig.incomplete,
  };
  if (withModels) {
    out.models = modelList(fig).map((m) => ({ model: m.model, records: m.records, tokens: m.tokens, cache_read_tokens: m.cacheRead, pico_dollars: m.pico, unpriced_records: m.unpriced }));
  }
  return out;
}

/**
 * Build a v6 export from a run report. Only the allowed fields are kept; credits stay at full precision.
 * `elapsed` maps stage name to actual elapsed hours (missing = 0); `multipliers` maps stage name to the
 * applied multiplier (missing = 1); `cocomo` maps stage name to its COCOMO II hours (missing or null =
 * none); `scope` defaults to "default"; `complexity` is the level name, or '' for no complexity.
 * `totals` is the result of `attribute`: stages may carry `claude` figures, and `totals.claude.outside`
 * those of no stage. `creditCost` and `pricesAsOf` are written once. No paths, hashes, basis text,
 * session ids, project names, prompts or sizes are ever added (NFR1, NFR5).
 * @returns {object}
 */
export function buildExport({
  toolVersion,
  person,
  intent,
  scope = 'default',
  complexity = '',
  exportedAt,
  totals,
  elapsed,
  multipliers,
  cocomo,
  creditCost,
  pricesAsOf = PRICES_AS_OF,
}) {
  const hours = (stage) => (elapsed instanceof Map ? elapsed.get(stage) : undefined) ?? 0;
  const mult = (stage) => (multipliers instanceof Map ? multipliers.get(stage) : undefined) ?? 1;
  const coco = (stage) => (cocomo instanceof Map ? cocomo.get(stage) : undefined) ?? null;
  return {
    format_version: FORMAT_VERSION,
    tool_version: toolVersion,
    person,
    intent,
    scope,
    complexity,
    exported_at: exportedAt,
    credit_cost: creditCost ?? DEFAULT_CREDIT_COST,
    prices_as_of: pricesAsOf,
    stages: totals.stages.map((s) => ({
      stage: s.stage,
      credits: s.credits,
      elapsed_hours: hours(s.stage),
      multiplier: mult(s.stage),
      cocomo_hours: coco(s.stage),
      claude: exportClaude(s.claude),
    })),
    outside: totals.outside,
    outside_claude: exportClaude(totals.claude?.outside ?? null),
  };
}

/** JSON text of an export (credits at full precision). */
export function toJson(exp) {
  return JSON.stringify(exp, null, 2) + '\n';
}

/** Wrap a CSV field in double quotes when it holds a comma, a double quote or a line break. */
export function csvField(value) {
  const s = String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV text of an export: one row per stage (kind "stage") and a last row with kind "outside". */
export function toCsv(exp) {
  const head = [exp.format_version, exp.tool_version, exp.person, exp.intent, exp.scope, exp.complexity, exp.exported_at];
  const claudeCells = (c) => (c ? [c.tokens, c.cache_read_tokens ?? 0, c.pico_dollars, c.unpriced_records, c.incomplete_records] : ['', '', '', '', '']);
  const row = (kind, stage, credits, hours, multiplier, cocomo, claude) =>
    [...head, kind, stage, credits, hours, multiplier, cocomo, exp.credit_cost, exp.prices_as_of, ...claudeCells(claude)].map(csvField).join(',');
  const lines = [CSV_COLUMNS.join(',')];
  for (const s of exp.stages) {
    lines.push(row('stage', s.stage, s.credits, s.elapsed_hours, s.multiplier, s.cocomo_hours === null || s.cocomo_hours === undefined ? '' : s.cocomo_hours, s.claude));
  }
  lines.push(row('outside', '', exp.outside, '', '', '', exp.outside_claude));
  return lines.join('\n') + '\n';
}

/** Text of an export in the given format ('json' or 'csv'). */
export function serializeExport(exp, format) {
  return format === 'csv' ? toCsv(exp) : toJson(exp);
}

/**
 * Split CSV text into rows of fields (RFC 4180 style: quoted fields may hold commas,
 * doubled quotes and line breaks). Returns null when a quote is left open.
 * @returns {string[][]|null}
 */
export function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
      } else {
        field += c;
      }
      i++;
      continue;
    }
    if (c === '"' && field === '') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += c;
    }
    i++;
  }
  if (inQuotes) return null;
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

const NUMBER_TEXT = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;

/** Turn parsed CSV rows into an export object, or return {reason}. */
function csvToExport(rows) {
  if (rows.length === 0) return { reason: 'the file is empty' };
  const head = rows[0].join(',');
  const v6 = head === CSV_COLUMNS.join(',');
  const v5 = v6 || head === CSV_COLUMNS_V5.join(',');
  const v4 = v5 || head === CSV_COLUMNS_V4.join(',');
  const v3 = v4 || head === CSV_COLUMNS_V3.join(',');
  const v2only = head === CSV_COLUMNS_V2.join(',');
  const v2 = v3 || v2only;
  if (!v2 && head !== CSV_COLUMNS_V1.join(',')) {
    return { reason: `the CSV header row is not the expected one (expected ${CSV_COLUMNS.join(',')})` };
  }
  const width = v6 ? CSV_COLUMNS.length : v5 ? CSV_COLUMNS_V5.length : v4 ? CSV_COLUMNS_V4.length : v3 ? CSV_COLUMNS_V3.length : v2 ? CSV_COLUMNS_V2.length : CSV_COLUMNS_V1.length;
  const body = rows.slice(1).filter((r) => !(r.length === 1 && r[0] === ''));
  if (body.length === 0) return { reason: 'there is no stage row' };
  let meta = null;
  const stages = [];
  let outside;
  let outsideClaude = null;
  const WHOLE = /^\d+$/;
  const claudeOf = (cells) => {
    const [tokens, cacheRead, pico, unpriced, incomplete] = cells.map((c) => c.trim());
    if (tokens === '' && cacheRead === '' && pico === '' && unpriced === '' && incomplete === '') return { value: null };
    if (!WHOLE.test(tokens)) return { reason: `claude_tokens "${tokens}" is not a whole number` };
    if (!WHOLE.test(cacheRead)) return { reason: `claude_cache_read_tokens "${cacheRead}" is not a whole number` };
    if (!WHOLE.test(pico)) return { reason: `claude_pico_dollars "${pico}" is not a whole number` };
    if (!WHOLE.test(unpriced)) return { reason: `claude_unpriced_records "${unpriced}" is not a whole number` };
    if (!WHOLE.test(incomplete)) return { reason: `claude_incomplete_records "${incomplete}" is not a whole number` };
    return { value: { tokens: Number(tokens), cache_read_tokens: Number(cacheRead), pico_dollars: pico, unpriced_records: Number(unpriced), incomplete_records: Number(incomplete) } };
  };
  for (const r of body) {
    if (r.length !== width) return { reason: `a CSV row does not have ${width} columns` };
    let fv, tv, person, intent, scope, complexity, at, kind, stage, credits, hours, multiplier, cocomo, creditCost, asOf, claudeCells;
    if (v3) [fv, tv, person, intent, scope, complexity, at, kind, stage, credits, hours, multiplier, cocomo] = r;
    else if (v2) [fv, tv, person, intent, scope, at, kind, stage, credits, hours] = r;
    else [fv, tv, person, intent, at, kind, stage, credits] = r;
    if (v6) {
      creditCost = r[13];
      asOf = r[14];
      claudeCells = r.slice(15, 20);
    }
    const m = [fv, tv, person, intent, scope, complexity, at, creditCost, asOf].join('\u0000');
    if (meta === null) meta = { text: m, fv, tv, person, intent, scope, complexity, at, creditCost, asOf };
    else if (meta.text !== m) return { reason: 'the rows disagree on version, person, intent, scope, complexity, time, credit cost or price table date' };
    if (!NUMBER_TEXT.test(credits.trim())) return { reason: `credits "${credits}" is not a number` };
    const value = Number(credits);
    let claude = null;
    if (v6) {
      const c = claudeOf(claudeCells);
      if (c.reason) return { reason: c.reason };
      claude = c.value;
    }
    if (kind === 'stage') {
      const s = { stage, credits: value };
      if (v2) {
        if (!NUMBER_TEXT.test(hours.trim())) return { reason: `elapsed_hours "${hours}" is not a number` };
        s.elapsed_hours = Number(hours);
      }
      if (v4) {
        if (!NUMBER_TEXT.test(multiplier.trim())) return { reason: `multiplier "${multiplier}" is not a number` };
        s.multiplier = Number(multiplier);
      }
      if (v5) {
        if (cocomo.trim() === '') s.cocomo_hours = null;
        else if (!NUMBER_TEXT.test(cocomo.trim())) return { reason: `cocomo_hours "${cocomo}" is not a number` };
        else s.cocomo_hours = Number(cocomo);
      }
      if (v6) s.claude = claude;
      stages.push(s);
    } else if (kind === 'outside') {
      if (outside !== undefined) return { reason: 'there is more than one outside row' };
      outside = value;
      outsideClaude = claude;
    } else return { reason: `unknown row kind "${kind}"` };
  }
  if (!/^\d+$/.test(meta.fv.trim())) return { reason: 'format_version is not a whole number' };
  const value = {
    format_version: Number(meta.fv),
    tool_version: meta.tv,
    person: meta.person,
    intent: meta.intent,
    exported_at: meta.at,
    stages,
    outside,
  };
  if (v2) value.scope = meta.scope;
  if (v3) value.complexity = meta.complexity;
  if (v6) {
    if (!NUMBER_TEXT.test(meta.creditCost.trim())) return { reason: `credit_cost "${meta.creditCost}" is not a number` };
    value.credit_cost = Number(meta.creditCost);
    value.prices_as_of = meta.asOf;
    value.outside_claude = outsideClaude;
  }
  return { value };
}

const isWhole = (n) => Number.isInteger(n) && n >= 0;

/** The reason a Claude Code figure block of an export is unusable (null or undefined is fine), or null. */
function claudeProblem(c, where) {
  if (c === null || c === undefined) return null;
  if (typeof c !== 'object' || Array.isArray(c)) return `Claude Code figures of ${where} are not an object`;
  if (!isWhole(c.tokens)) return `claude tokens of ${where} is not a whole number`;
  if (c.cache_read_tokens !== undefined && !isWhole(c.cache_read_tokens)) return `claude cache_read_tokens of ${where} is not a whole number`;
  if (typeof c.pico_dollars !== 'string' || !/^\d+$/.test(c.pico_dollars)) return `claude pico_dollars of ${where} is not a whole number text`;
  if (!isWhole(c.unpriced_records)) return `claude unpriced_records of ${where} is not a whole number`;
  if (!isWhole(c.incomplete_records)) return `claude incomplete_records of ${where} is not a whole number`;
  if (c.models !== undefined) {
    if (!Array.isArray(c.models)) return `claude models of ${where} is not a list`;
    for (const m of c.models) {
      if (m === null || typeof m !== 'object' || typeof m.model !== 'string' || m.model === '') return `a claude model of ${where} has no name`;
      if (!isWhole(m.records) || !isWhole(m.tokens) || (m.cache_read_tokens !== undefined && !isWhole(m.cache_read_tokens)) || !isWhole(m.unpriced_records) || typeof m.pico_dollars !== 'string' || !/^\d+$/.test(m.pico_dollars)) {
        return `claude model "${m.model}" of ${where} has a figure that is not a whole number`;
      }
    }
  }
  return null;
}

/** The Claude Code block as kept by the reader: only the allowed fields. */
function keepClaude(c) {
  if (c === null || c === undefined) return null;
  const out = { tokens: c.tokens, cache_read_tokens: c.cache_read_tokens ?? 0, pico_dollars: c.pico_dollars, unpriced_records: c.unpriced_records, incomplete_records: c.incomplete_records };
  if (c.models !== undefined) {
    out.models = c.models.map((m) => ({ model: m.model, records: m.records, tokens: m.tokens, cache_read_tokens: m.cache_read_tokens ?? 0, pico_dollars: m.pico_dollars, unpriced_records: m.unpriced_records }));
  }
  return out;
}

const isNumber = (n) => typeof n === 'number' && Number.isFinite(n);

/**
 * Check every ExportFile constraint (BR4.2). Returns the reason it is unusable, or null.
 * @param {any} e
 */
export function exportProblem(e) {
  if (e === null || typeof e !== 'object' || Array.isArray(e)) return 'it is not an export object';
  for (const k of ['format_version', 'tool_version', 'person', 'intent', 'exported_at', 'stages', 'outside']) {
    if (e[k] === undefined || e[k] === null) return `required field "${k}" is missing`;
  }
  if (!Number.isInteger(e.format_version) || e.format_version < 1) return 'format_version is not a whole number';
  if (e.format_version > FORMAT_VERSION) {
    return `format_version ${e.format_version} is newer than this tool reads (${FORMAT_VERSION})`;
  }
  if (typeof e.tool_version !== 'string') return 'tool_version is not text';
  if (typeof e.exported_at !== 'string' || Number.isNaN(Date.parse(e.exported_at))) {
    return 'exported_at is not a valid time';
  }
  if (typeof e.person !== 'string' || e.person.trim() === '') return 'person is empty';
  if (typeof e.intent !== 'string' || e.intent.trim() === '') return 'intent is empty';
  const v2 = e.format_version >= 2;
  if (v2 && (typeof e.scope !== 'string' || e.scope.trim() === '')) {
    return e.scope === undefined || e.scope === null ? 'required field "scope" is missing' : 'scope is empty';
  }
  if (e.format_version >= 3) {
    if (typeof e.complexity !== 'string' || !COMPLEXITY_VALUES.includes(e.complexity)) {
      return e.complexity === undefined || e.complexity === null
        ? 'required field "complexity" is missing'
        : 'complexity is not empty, small, medium or large';
    }
  }
  if (!Array.isArray(e.stages)) return 'stages is not a list';
  if (e.stages.length === 0) return 'there is no stage row';
  const seen = new Set();
  for (const s of e.stages) {
    if (s === null || typeof s !== 'object' || typeof s.stage !== 'string' || s.stage === '') {
      return 'a stage has no name';
    }
    if (s.stage === OUTSIDE) return `a stage is named like the outside row ("${OUTSIDE}")`;
    if (seen.has(s.stage)) return `stage "${s.stage}" appears twice`;
    seen.add(s.stage);
    if (!isNumber(s.credits)) return `credits of stage "${s.stage}" is not a number`;
    if (s.credits < 0) return `credits of stage "${s.stage}" is negative`;
    if (v2) {
      if (!isNumber(s.elapsed_hours)) return `elapsed_hours of stage "${s.stage}" is not a number`;
      if (s.elapsed_hours < 0) return `elapsed_hours of stage "${s.stage}" is negative`;
    }
    if (e.format_version >= 4) {
      if (!isNumber(s.multiplier)) return `multiplier of stage "${s.stage}" is not a number`;
      if (s.multiplier < MULTIPLIER_RANGE[0] || s.multiplier > MULTIPLIER_RANGE[1]) {
        return `multiplier of stage "${s.stage}" is outside ${MULTIPLIER_RANGE[0]} to ${MULTIPLIER_RANGE[1]}`;
      }
    }
    if (e.format_version >= 5 && s.cocomo_hours !== null) {
      if (!isNumber(s.cocomo_hours)) return `cocomo_hours of stage "${s.stage}" is not a number or null`;
      if (s.cocomo_hours < 0) return `cocomo_hours of stage "${s.stage}" is negative`;
    }
    if (e.format_version >= 6) {
      const p = claudeProblem(s.claude, `stage "${s.stage}"`);
      if (p) return p;
    }
  }
  if (!isNumber(e.outside)) return 'outside credits is not a number';
  if (e.outside < 0) return 'outside credits is negative';
  if (e.format_version >= 6) {
    if (!isNumber(e.credit_cost) || e.credit_cost <= 0) return e.credit_cost === undefined || e.credit_cost === null ? 'required field "credit_cost" is missing' : 'credit_cost is not a number above zero';
    if (typeof e.prices_as_of !== 'string') return 'required field "prices_as_of" is missing';
    const p = claudeProblem(e.outside_claude, 'the outside row');
    if (p) return p;
  }
  return null;
}

/**
 * Read export text (JSON, or CSV when it does not start with "{") and check it.
 * The person is trimmed. Only the allowed fields are kept.
 * @returns {{export:object}|{reason:string}}
 */
export function parseExport(text) {
  const body = String(text).replace(/^\uFEFF/, '');
  if (body.trim() === '') return { reason: 'the file is empty' };
  let obj;
  if (body.trimStart().startsWith('{')) {
    try {
      obj = JSON.parse(body);
    } catch {
      return { reason: 'it is not valid JSON' };
    }
  } else {
    const rows = parseCsvRows(body);
    if (rows === null) return { reason: 'it is not valid CSV (a quote is left open)' };
    const r = csvToExport(rows);
    if (r.reason) return { reason: r.reason };
    obj = r.value;
  }
  const problem = exportProblem(obj);
  if (problem) return { reason: problem };
  const v2 = obj.format_version >= 2;
  const out = {
    format_version: obj.format_version,
    tool_version: obj.tool_version,
    person: obj.person.trim(),
    intent: obj.intent,
    exported_at: obj.exported_at,
    // Multiplier 1 for an export older than v4 (NFR3).
    stages: obj.stages.map((s) => {
      const m = obj.format_version >= 4 ? s.multiplier : 1;
      const base = v2
        ? { stage: s.stage, credits: s.credits, elapsed_hours: s.elapsed_hours, multiplier: m }
        : { stage: s.stage, credits: s.credits, multiplier: m };
      // cocomo_hours only for a v5 export; an older file has none (FR6.2).
      const withCocomo = obj.format_version >= 5 ? { ...base, cocomo_hours: s.cocomo_hours } : base;
      // Claude Code figures only for a v6 export; an older file has none (n/a in combine).
      return obj.format_version >= 6 ? { ...withCocomo, claude: keepClaude(s.claude) } : withCocomo;
    }),
    outside: obj.outside,
  };
  if (obj.format_version >= 6) {
    out.credit_cost = obj.credit_cost;
    out.prices_as_of = obj.prices_as_of;
    out.outside_claude = keepClaude(obj.outside_claude);
  }
  if (v2) {
    // Same key order as buildExport, so a round trip gives equal objects.
    const head = {
      format_version: out.format_version,
      tool_version: out.tool_version,
      person: out.person,
      intent: out.intent,
      scope: obj.scope,
    };
    if (obj.format_version >= 3) head.complexity = obj.complexity;
    return { export: { ...head, exported_at: out.exported_at, ...(obj.format_version >= 6 ? { credit_cost: out.credit_cost, prices_as_of: out.prices_as_of } : {}), stages: out.stages, outside: out.outside, ...(obj.format_version >= 6 ? { outside_claude: out.outside_claude } : {}) } };
  }
  return { export: out };
}

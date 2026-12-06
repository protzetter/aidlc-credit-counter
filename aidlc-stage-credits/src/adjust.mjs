// Pure logic for content-adjusted manual hours: parse the adjustments file, clamp a multiplier and
// apply the multipliers to the rate-table hours. No file access: the text and the hours come in.

/** Format version of the adjustments file this tool reads (FR2.2). */
export const ADJUST_FORMAT_VERSION = 1;
/** Lowest multiplier applied (FR3.1). */
export const MULTIPLIER_MIN = 0.25;
/** Highest multiplier applied (FR3.1). */
export const MULTIPLIER_MAX = 4;
/** Project file read when `--adjust-file` is not given (FR2.1), relative to the project root. */
export const PROJECT_ADJUST_FILE = 'aidlc/stage-credits-adjustments.json';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Check adjustments-file text. `basis` (a list of strings) is accepted and dropped unless `keepBasis`
 * is set (the `adjust` command keeps it so a rewrite loses nothing); `report`, `export` and `combine`
 * never keep or export it (NFR1). Returns the adjustments (intent to stage to `{multiplier}`) or an `{error}`
 * that names the file, and the intent and stage where there is one (FR2.2, FR2.5).
 * @param {string} text
 * @param {string} label file name used in messages
 * @param {{keepBasis?:boolean}} [options]
 * @returns {{adjustments:Map<string,Map<string,{multiplier:number,basis?:string[]}>>}|{error:string}}
 */
export function parseAdjustments(text, label, { keepBasis = false } = {}) {
  let obj;
  try {
    obj = JSON.parse(String(text).replace(/^\uFEFF/, ''));
  } catch {
    return { error: `Adjustments file ${label} is not valid JSON.` };
  }
  if (!isObject(obj)) return { error: `Adjustments file ${label} must hold an object.` };
  for (const k of Object.keys(obj)) {
    if (k !== 'format_version' && k !== 'intents') return { error: `Adjustments file ${label} has unknown key "${k}".` };
  }
  if (obj.format_version !== ADJUST_FORMAT_VERSION) {
    return { error: `Adjustments file ${label}: format_version must be ${ADJUST_FORMAT_VERSION}.` };
  }
  if (!isObject(obj.intents)) return { error: `Adjustments file ${label}: "intents" must be an object.` };
  const adjustments = new Map();
  for (const intent of Object.keys(obj.intents)) {
    const stages = obj.intents[intent];
    if (!isObject(stages)) return { error: `Adjustments file ${label}: intent "${intent}" must be an object.` };
    const byStage = new Map();
    for (const stage of Object.keys(stages)) {
      const e = stages[stage];
      const where = `intent "${intent}", stage "${stage}"`;
      if (!isObject(e)) return { error: `Adjustments file ${label}: ${where} must be an object.` };
      for (const k of Object.keys(e)) {
        if (k !== 'multiplier' && k !== 'basis') return { error: `Adjustments file ${label}: ${where} has unknown key "${k}".` };
      }
      if (typeof e.multiplier !== 'number' || !Number.isFinite(e.multiplier) || e.multiplier <= 0) {
        return { error: `Adjustments file ${label}: ${where}: multiplier must be a positive number.` };
      }
      if (e.basis !== undefined && !(Array.isArray(e.basis) && e.basis.every((b) => typeof b === 'string'))) {
        return { error: `Adjustments file ${label}: ${where}: basis must be a list of text.` };
      }
      byStage.set(stage, keepBasis && e.basis !== undefined ? { multiplier: e.multiplier, basis: [...e.basis] } : { multiplier: e.multiplier });
    }
    adjustments.set(intent, byStage);
  }
  return { adjustments };
}

/**
 * Limit a multiplier to 0.25 to 4.0 (FR3.1).
 * @returns {{multiplier:number, clamped:boolean}}
 */
export function clampMultiplier(m) {
  if (m < MULTIPLIER_MIN) return { multiplier: MULTIPLIER_MIN, clamped: true };
  if (m > MULTIPLIER_MAX) return { multiplier: MULTIPLIER_MAX, clamped: true };
  return { multiplier: m, clamped: false };
}

/**
 * Add the adjusted figures to the hours from `computeHours`. Every row gets `multiplier`, `clamped`,
 * `adjManual` (manual x multiplier) and `adjSaved` (adjManual - actual); a stage with no entry, or no
 * adjustments at all (null), has multiplier 1 (FR1.2, FR2.3). The rate-table figures stay as they are.
 * An entry whose stage has no row in an intent of this run is a warning (FR2.6). An entry for an intent
 * that is not in this run is a warning only when it is not among `knownIntents` either: an intent left
 * out by `--intent`, or not the active one for `export`, is not a mistake in the file.
 * @param {{rows:object[], total:object}} hours
 * @param {Map<string,Map<string,{multiplier:number}>>|null} adjustments
 * @param {Iterable<string>} [knownIntents] every intent of the space; when absent, any intent not in
 *   this run gives a warning
 * @returns {{rows:object[], total:object, warnings:string[]}}
 */
export function applyAdjustments(hours, adjustments, knownIntents) {
  const known = knownIntents === undefined ? null : new Set(knownIntents);
  const rows = hours.rows.map((r) => {
    const entry = adjustments?.get(r.intent)?.get(r.stage);
    const { multiplier, clamped } = entry ? clampMultiplier(entry.multiplier) : { multiplier: 1, clamped: false };
    const adjManual = r.manual * multiplier;
    return { ...r, multiplier, clamped, adjManual, adjSaved: adjManual - r.actual };
  });
  const total = { ...hours.total, adjManual: 0, adjSaved: 0, clampedCount: 0 };
  for (const r of rows) {
    total.adjManual += r.adjManual;
    total.adjSaved += r.adjSaved;
    if (r.clamped) total.clampedCount++;
  }
  const warnings = [];
  if (adjustments) {
    for (const [intent, stages] of adjustments) {
      const stagesOfIntent = new Set(rows.filter((r) => r.intent === intent).map((r) => r.stage));
      const intentKnown = rows.some((r) => r.intent === intent);
      if (!intentKnown && known !== null && known.has(intent)) continue;
      for (const stage of stages.keys()) {
        if (!stagesOfIntent.has(stage)) {
          warnings.push(
            intentKnown
              ? `Warning: adjustments entry for intent ${intent}, stage ${stage} matches no stage and is ignored.`
              : `Warning: adjustments entry for intent ${intent} (stage ${stage}) matches no intent in this run and is ignored.`,
          );
        }
      }
    }
  }
  return { rows, total, warnings };
}

// Every JSON object that could be the reply: the whole text, each fenced block, and each balanced
// `{ ... }` that starts at a brace (string-aware), so JSON inside prose is found.
function replyCandidates(text) {
  const out = [text.trim()];
  for (const m of text.matchAll(/```[a-zA-Z]*\s*\n([\s\S]*?)```/g)) out.push(m[1].trim());
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '{') continue;
    let depth = 0;
    let inString = false;
    for (let j = i; j < text.length; j++) {
      const c = text[j];
      if (inString) {
        if (c === '\\') j++;
        else if (c === '"') inString = false;
      } else if (c === '"') inString = true;
      else if (c === '{') depth++;
      else if (c === '}' && --depth === 0) {
        out.push(text.slice(i, j + 1));
        break;
      }
    }
  }
  return out;
}

/**
 * Read the assistant's reply (FR3.4, FR3.5): JSON that maps intent, then stage, to `{multiplier, basis}`,
 * plain, in a fenced block or surrounded by prose. Every intent and stage must be one that was asked
 * about, each multiplier a positive number, each `basis` a list of text. A multiplier outside 0.25 to
 * 4.0 is accepted as it is (the report limits and marks it, FR3.5). Nothing usable gives an `{error}`.
 * @param {string} text the assistant's standard output
 * @param {Map<string,Iterable<string>>} asked intent to the stages that were sent
 * @returns {{entries:Map<string,Map<string,{multiplier:number,basis:string[]}>>}|{error:string}}
 */
export function extractReply(text, asked) {
  let obj;
  for (const c of replyCandidates(String(text))) {
    try {
      const v = JSON.parse(c);
      if (isObject(v)) {
        obj = v;
        break;
      }
    } catch {
      // not JSON; try the next candidate
    }
  }
  if (obj === undefined) return { error: 'The assistant reply holds no JSON object.' };
  const entries = new Map();
  for (const intent of Object.keys(obj)) {
    if (!asked.has(intent)) return { error: `The assistant reply names intent "${intent}", which was not asked about.` };
    const stages = obj[intent];
    if (!isObject(stages)) return { error: `The assistant reply: intent "${intent}" must be an object.` };
    const allowed = new Set(asked.get(intent));
    const byStage = new Map();
    for (const stage of Object.keys(stages)) {
      const where = `intent "${intent}", stage "${stage}"`;
      if (!allowed.has(stage)) return { error: `The assistant reply names ${where}, which was not asked about.` };
      const e = stages[stage];
      if (!isObject(e)) return { error: `The assistant reply: ${where} must be an object.` };
      if (typeof e.multiplier !== 'number' || !Number.isFinite(e.multiplier) || e.multiplier <= 0) {
        return { error: `The assistant reply: ${where}: multiplier must be a positive number.` };
      }
      if (e.basis !== undefined && !(Array.isArray(e.basis) && e.basis.every((b) => typeof b === 'string'))) {
        return { error: `The assistant reply: ${where}: basis must be a list of text.` };
      }
      byStage.set(stage, { multiplier: e.multiplier, basis: e.basis === undefined ? [] : [...e.basis] });
    }
    if (byStage.size > 0) entries.set(intent, byStage);
  }
  if (entries.size === 0) return { error: 'The assistant reply holds no stage multiplier.' };
  return { entries };
}

/**
 * Put the computed entries into the existing ones (FR5.1): an entry of a stage the reply covers is
 * replaced, every other entry and intent stays as it is. Neither input is changed.
 * @returns {Map<string,Map<string,{multiplier:number,basis?:string[]}>>}
 */
export function mergeAdjustments(existing, computed) {
  const out = new Map();
  for (const [intent, stages] of existing ?? []) out.set(intent, new Map(stages));
  for (const [intent, stages] of computed) {
    const target = out.get(intent) ?? new Map();
    for (const [stage, e] of stages) target.set(stage, e);
    out.set(intent, target);
  }
  return out;
}

const byKey = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The adjustments-file text (FR1.3, FR5.2, NFR2): `format_version` 1, intents and stages in sorted
 * order, `multiplier` then `basis`, two-space indent, one final newline.
 */
export function serializeAdjustments(map) {
  const intents = {};
  for (const intent of [...map.keys()].sort(byKey)) {
    const stages = {};
    const src = map.get(intent);
    for (const stage of [...src.keys()].sort(byKey)) {
      const e = src.get(stage);
      stages[stage] = e.basis === undefined ? { multiplier: e.multiplier } : { multiplier: e.multiplier, basis: e.basis };
    }
    intents[intent] = stages;
  }
  return `${JSON.stringify({ format_version: ADJUST_FORMAT_VERSION, intents }, null, 2)}\n`;
}

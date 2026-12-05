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
 * Check adjustments-file text. `basis` (a list of strings) is accepted and dropped; it is never kept
 * or exported (NFR1). Returns the adjustments (intent to stage to `{multiplier}`) or an `{error}`
 * that names the file, and the intent and stage where there is one (FR2.2, FR2.5).
 * @param {string} text
 * @param {string} label file name used in messages
 * @returns {{adjustments:Map<string,Map<string,{multiplier:number}>>}|{error:string}}
 */
export function parseAdjustments(text, label) {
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
      byStage.set(stage, { multiplier: e.multiplier });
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
 * @param {{rows:object[], total:object}} hours
 * @param {Map<string,Map<string,{multiplier:number}>>|null} adjustments
 * @returns {{rows:object[], total:object, warnings:string[]}}
 */
export function applyAdjustments(hours, adjustments) {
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
      const known = new Set(rows.filter((r) => r.intent === intent).map((r) => r.stage));
      const intentKnown = rows.some((r) => r.intent === intent);
      for (const stage of stages.keys()) {
        if (!known.has(stage)) {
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

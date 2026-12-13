// COCOMO II.2000 Post-Architecture effort in hours, from lines of code. Pure: no file access, no
// process; the settings and the size come in as arguments, so the same input gives the same output.

/** Rating names, lowest first. */
export const RATINGS = ['very_low', 'low', 'nominal', 'high', 'very_high', 'extra_high'];

// Published values per rating, in the order of RATINGS; null = the model gives no value (refused).
/** Scale factors: `B = 0.91 + 0.01 x sum`. */
export const SCALE_FACTORS = {
  PREC: [6.2, 4.96, 3.72, 2.48, 1.24, 0],
  FLEX: [5.07, 4.05, 3.04, 2.03, 1.01, 0],
  RESL: [7.07, 5.65, 4.24, 2.83, 1.41, 0],
  TEAM: [5.48, 4.38, 3.29, 2.19, 1.1, 0],
  PMAT: [7.8, 6.24, 4.68, 3.12, 1.56, 0],
};

/** Effort multipliers. */
export const EFFORT_MULTIPLIERS = {
  RELY: [0.82, 0.92, 1.0, 1.1, 1.26, null],
  DATA: [null, 0.9, 1.0, 1.14, 1.28, null],
  CPLX: [0.73, 0.87, 1.0, 1.17, 1.34, 1.74],
  RUSE: [null, 0.95, 1.0, 1.07, 1.15, 1.24],
  DOCU: [0.81, 0.91, 1.0, 1.11, 1.23, null],
  TIME: [null, null, 1.0, 1.11, 1.29, 1.63],
  STOR: [null, null, 1.0, 1.05, 1.17, 1.46],
  PVOL: [null, 0.87, 1.0, 1.15, 1.3, null],
  ACAP: [1.42, 1.19, 1.0, 0.85, 0.71, null],
  PCAP: [1.34, 1.15, 1.0, 0.88, 0.76, null],
  PCON: [1.29, 1.12, 1.0, 0.9, 0.81, null],
  APEX: [1.22, 1.1, 1.0, 0.88, 0.81, null],
  PLEX: [1.19, 1.09, 1.0, 0.91, 0.85, null],
  LTEX: [1.2, 1.09, 1.0, 0.91, 0.84, null],
  TOOL: [1.17, 1.09, 1.0, 0.9, 0.78, null],
  SITE: [1.22, 1.09, 1.0, 0.93, 0.86, 0.8],
  SCED: [1.43, 1.14, 1.0, 1.0, 1.0, null],
};

const NOMINAL = RATINGS.indexOf('nominal');

const nominalOf = (table) => Object.fromEntries(Object.keys(table).map((k) => [k, table[k][NOMINAL]]));

/** Published COCOMO II.2000 nominal settings: A 2.94, every entry nominal, 152 hours per person-month. */
export const DEFAULT_COCOMO = {
  a: 2.94,
  hoursPerPersonMonth: 152,
  scale: nominalOf(SCALE_FACTORS),
  multipliers: nominalOf(EFFORT_MULTIPLIERS),
  factors: {},
  lines: 'gross',
};

/** How lines are counted: every added line (`gross`) or net of rewrites and removals (`net`). */
export const LINE_MODES = ['gross', 'net'];

/**
 * The correction factor for an intent's scope: `factors[scope]`, else `factor`, else 1.
 * @param {object} [settings] from `parseCocomo`
 * @param {string} scope
 */
export function factorFor(settings, scope) {
  const f = settings?.factors?.[scope];
  if (typeof f === 'number') return f;
  return typeof settings?.factor === 'number' ? settings.factor : 1;
}

const isObject = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
const isPositive = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

// Resolve one object of rating names against a value table; `where` is "cocomo.scale" and so on.
function parseRatings(obj, table, where, label) {
  if (!isObject(obj)) return { error: `Rates file ${label}: ${where} must be an object.` };
  const out = {};
  for (const name of Object.keys(obj)) {
    if (!Object.prototype.hasOwnProperty.call(table, name)) {
      return { error: `Rates file ${label}: ${where}.${name} is not a known name.` };
    }
    const rating = obj[name];
    const idx = typeof rating === 'string' ? RATINGS.indexOf(rating) : -1;
    if (idx < 0) {
      return { error: `Rates file ${label}: ${where}.${name} has unknown rating ${JSON.stringify(rating)}; use ${RATINGS.join(', ')}.` };
    }
    const value = table[name][idx];
    if (value === null) return { error: `Rates file ${label}: ${where}.${name} has no value for rating "${rating}".` };
    out[name] = value;
  }
  return { values: out };
}

/**
 * Check a `cocomo` block of the rates file. Returns `{settings}` (ratings resolved to numbers, unset
 * fields defaulted) or `{error}` naming the file and the field.
 * @returns {{settings:object}|{error:string}}
 */
export function parseCocomo(obj, label) {
  if (!isObject(obj)) return { error: `Rates file ${label}: cocomo must be an object.` };
  for (const k of Object.keys(obj)) {
    if (!['a', 'hours_per_person_month', 'scale', 'multipliers', 'factor', 'factors', 'lines'].includes(k)) {
      return { error: `Rates file ${label}: cocomo has unknown field "${k}".` };
    }
  }
  for (const k of ['a', 'hours_per_person_month', 'factor']) {
    if (obj[k] !== undefined && !isPositive(obj[k])) {
      return { error: `Rates file ${label}: cocomo.${k} must be a number above zero.` };
    }
  }
  if (obj.lines !== undefined && !LINE_MODES.includes(obj.lines)) {
    return { error: `Rates file ${label}: cocomo.lines must be "gross" or "net".` };
  }
  const factors = {};
  if (obj.factors !== undefined) {
    if (!isObject(obj.factors)) return { error: `Rates file ${label}: cocomo.factors must be an object.` };
    for (const scope of Object.keys(obj.factors)) {
      if (!isPositive(obj.factors[scope])) {
        return { error: `Rates file ${label}: cocomo.factors.${scope} must be a number above zero.` };
      }
      factors[scope] = obj.factors[scope];
    }
  }
  const settings = {
    a: obj.a ?? DEFAULT_COCOMO.a,
    hoursPerPersonMonth: obj.hours_per_person_month ?? DEFAULT_COCOMO.hoursPerPersonMonth,
    scale: { ...DEFAULT_COCOMO.scale },
    multipliers: { ...DEFAULT_COCOMO.multipliers },
    factors,
    lines: obj.lines ?? 'gross',
  };
  if (obj.factor !== undefined) settings.factor = obj.factor;
  if (obj.factor !== undefined || obj.factors !== undefined || obj.lines !== undefined) settings.calibration = true;
  if (obj.scale !== undefined) {
    const r = parseRatings(obj.scale, SCALE_FACTORS, 'cocomo.scale', label);
    if (r.error) return r;
    Object.assign(settings.scale, r.values);
  }
  if (obj.multipliers !== undefined) {
    const r = parseRatings(obj.multipliers, EFFORT_MULTIPLIERS, 'cocomo.multipliers', label);
    if (r.error) return r;
    Object.assign(settings.multipliers, r.values);
  }
  return { settings };
}

/**
 * COCOMO II effort in hours for a size in lines: `PM = A x KLOC^B x product(multipliers)`,
 * `B = 0.91 + 0.01 x sum(scale factors)`, hours = PM x hours per person-month.
 * No value (null) for a size of zero or none, never 0.
 * @param {number|null|undefined} lines
 * @param {object} [settings] from `parseCocomo`; defaults to `DEFAULT_COCOMO`
 * @returns {number|null}
 */
export function cocomoHours(lines, settings = DEFAULT_COCOMO) {
  if (typeof lines !== 'number' || !Number.isFinite(lines) || lines <= 0) return null;
  const b = 0.91 + 0.01 * Object.values(settings.scale).reduce((s, v) => s + v, 0);
  const em = Object.values(settings.multipliers).reduce((p, v) => p * v, 1);
  return settings.a * Math.pow(lines / 1000, b) * em * settings.hoursPerPersonMonth;
}

/**
 * COCOMO II once per intent, split to its stages by share of lines (FR2.3, FR2.4). The intent figure
 * is `cocomoHours(total lines of the stages that have lines)`; a stage's share is the figure times its
 * lines over the total, so the shares add up to the intent figure. A stage without lines has no share
 * (null); an intent without any lines has no figure at all.
 * @param {Map<string,number|null|undefined>|undefined} sizesByStage stage name to lines
 * @param {object} [settings] from `parseCocomo`; defaults to `DEFAULT_COCOMO`
 * @returns {{figure:number|null, shares:Map<string,number|null>}}
 */
export function allocateCocomo(sizesByStage, settings = DEFAULT_COCOMO) {
  const lined = [];
  const shares = new Map();
  let total = 0;
  for (const [stage, lines] of sizesByStage ?? []) {
    if (typeof lines === 'number' && Number.isFinite(lines) && lines > 0) {
      lined.push([stage, lines]);
      total += lines;
    } else shares.set(stage, null);
  }
  const figure = cocomoHours(total, settings);
  for (const [stage, lines] of lined) shares.set(stage, figure === null ? null : (figure * lines) / total);
  return { figure, shares };
}

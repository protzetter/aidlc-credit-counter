// Claude model prices and exact money. Pure: no file access.
//
// SOURCE OF THE BUILT-IN TABLE: the AWS Bedrock price list, read on the as-of date below from the
// AWS Price List API (service code AmazonBedrockFoundationModels, provider Anthropic, region
// us-east-1, on-demand standard tokens, global cross-Region inference profile rates), US dollars per
// million tokens. Regional endpoints and priority tiers cost more, and batch costs less: set a
// `prices` entry in the rates file to use other rates. A model that the Bedrock list does not name
// has no built-in price and shows as "no price". Where Bedrock lists no 1 hour cache write price
// (Opus 4.1), the 5 minute price is used. Claude Mythos 5 lists only its regional prices, so its global
// prices are the regional ones divided by 1.1, which is how every other listed model relates.
//
// Money is exact. A price has at most 6 decimals per million tokens, so a price in dollars per
// million tokens times 1,000,000 is a whole number P, and tokens x P is a whole number of
// pico-dollars (1e-12 dollars). All sums are BigInt pico-dollars; cents are rounded half up once,
// when a figure is shown.

/** The as-of date of the built-in table (the day the values were read from the AWS price list). */
export const PRICES_AS_OF = '2026-12-30';

/** Where the built-in table comes from, for the explanation block and the export. */
export const PRICE_ORIGIN = Object.freeze({
  source: 'the AWS Bedrock price list (global inference profile rates, us-east-1, on-demand)',
  url: 'aws.amazon.com/bedrock/pricing',
  asOf: PRICES_AS_OF,
  unit: 'US dollars per million tokens',
});

/** The price fields of one model prefix, in the order they are written. */
export const PRICE_FIELDS = Object.freeze(['input', 'output', 'cache_write_5m', 'cache_write_1h', 'cache_read']);

const p = (input, output, cache_write_5m, cache_write_1h, cache_read) => Object.freeze({ input, output, cache_write_5m, cache_write_1h, cache_read });

/** Built-in prices per model prefix (the longest matching prefix wins). */
export const BUILT_IN_PRICES = Object.freeze({
  'claude-fable-5': p(10, 50, 12.5, 20, 1),
  'claude-fable-5-1': p(10, 50, 12.5, 20, 0.25),
  'claude-fable-5-2': p(8, 40, 10, 16, 0.2),
  'claude-mythos-5': p(10, 50, 12.5, 20, 1),
  'claude-mythos-5-1': p(10, 50, 12.5, 20, 0.25),
  'claude-mythos-5-2': p(8, 40, 10, 16, 0.2),
  'claude-opus-4-1': p(15, 75, 18.75, 18.75, 1.5),
  'claude-opus-4-5': p(5, 25, 6.25, 10, 0.5),
  'claude-opus-4-6': p(5, 25, 6.25, 10, 0.5),
  'claude-opus-4-7': p(5, 25, 6.25, 10, 0.5),
  'claude-opus-4-8': p(5, 25, 6.25, 10, 0.5),
  'claude-opus-5': p(5, 25, 6.25, 10, 0.5),
  'claude-opus-5-5': p(4, 20, 5, 8, 0.2),
  'claude-opus-5-6': p(4, 20, 5, 8, 0.2),
  'claude-sonnet-4-5': p(3, 15, 3.75, 6, 0.3),
  'claude-sonnet-4-6': p(3, 15, 3.75, 6, 0.3),
  'claude-sonnet-5': p(2, 10, 2.5, 4, 0.2),
  'claude-sonnet-5-5': p(2, 10, 2.5, 4, 0.1),
  'claude-sonnet-5-6': p(2, 10, 2.5, 4, 0.1),
  'claude-haiku-4-5': p(1, 5, 1.25, 2, 0.1),
  'claude-haiku-5-5': p(0.1, 0.5, 0.125, 0.2, 0.01),
});

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** True for a finite number of zero or more with at most 6 decimals. */
export function isPriceNumber(x) {
  return typeof x === 'number' && Number.isFinite(x) && x >= 0 && Number(x.toFixed(6)) === x;
}

/**
 * Check the `prices` entry of a rates file: `{ "<model prefix>": { input, output, cache_write_5m,
 * cache_write_1h, cache_read } }`, every field a number of zero or more with at most 6 decimals.
 * @returns {{prices:object}|{error:string}} the error names the file, the model prefix and the field
 */
export function parsePrices(entry, label) {
  if (!isObject(entry)) return { error: `Rates file ${label}: prices must be an object with one entry per model prefix.` };
  const prices = {};
  for (const prefix of Object.keys(entry)) {
    const e = entry[prefix];
    if (prefix === '') return { error: `Rates file ${label}: prices has an empty model prefix.` };
    if (!isObject(e)) return { error: `Rates file ${label}: prices "${prefix}" must be an object with ${PRICE_FIELDS.join(', ')}.` };
    for (const k of Object.keys(e)) {
      if (!PRICE_FIELDS.includes(k)) return { error: `Rates file ${label}: prices "${prefix}" has unknown field "${k}".` };
    }
    for (const f of PRICE_FIELDS) {
      if (e[f] === undefined) return { error: `Rates file ${label}: prices "${prefix}" field ${f} is missing.` };
      if (!isPriceNumber(e[f])) {
        return { error: `Rates file ${label}: prices "${prefix}" field ${f} must be a number of zero or more with at most 6 decimals.` };
      }
    }
    prices[prefix] = Object.freeze(Object.fromEntries(PRICE_FIELDS.map((f) => [f, e[f]])));
  }
  return { prices };
}

/** The table in effect: the built-in entries, each replaced by a file entry with the same prefix. */
export function mergePrices(builtIn, fromFile) {
  return { ...builtIn, ...(fromFile ?? {}) };
}

/**
 * The model name as the price table writes it: lower case, without a Bedrock ARN, a Bedrock
 * inference profile Region (`us.`, `eu.`, `global.`) or the `anthropic.` provider prefix.
 * `us.anthropic.claude-sonnet-4-5-20250929-v1:0` becomes `claude-sonnet-4-5-20250929-v1:0`.
 */
export function normalizeModel(model) {
  let m = String(model).toLowerCase();
  const slash = m.lastIndexOf('/');
  if (slash >= 0) m = m.slice(slash + 1);
  return m.replace(/^(?:[a-z0-9-]+\.)*anthropic\./, '');
}

/**
 * The price of a model: the entry with the longest prefix the model name starts with, or null.
 * @param {object} table prefix to price
 * @param {string|undefined|null} model
 */
export function priceFor(table, model) {
  if (typeof model !== 'string' || model === '') return null;
  const name = normalizeModel(model);
  let best = null;
  for (const prefix of Object.keys(table)) {
    if (name.startsWith(prefix) && (best === null || prefix.length > best.length)) best = prefix;
  }
  return best === null ? null : table[best];
}

const micro = (x) => BigInt(Math.round(x * 1e6));

/**
 * Exact cost of the known token kinds of a record, in pico-dollars (BigInt). `tokens` has `input`,
 * `output`, `cacheWrite5m`, `cacheWrite1h` and `cacheRead`; an unknown kind (null) adds nothing.
 */
export function costPico(tokens, price) {
  const kinds = [
    ['input', 'input'],
    ['output', 'output'],
    ['cacheWrite5m', 'cache_write_5m'],
    ['cacheWrite1h', 'cache_write_1h'],
    ['cacheRead', 'cache_read'],
  ];
  let sum = 0n;
  for (const [k, f] of kinds) {
    const n = tokens[k];
    if (typeof n === 'number' && Number.isFinite(n) && n > 0) sum += BigInt(n) * micro(price[f]);
  }
  return sum;
}

const PICO_PER_DOLLAR = 1000000000000n;
const PICO_PER_CENT = 10000000000n;

/** Kiro credits times the credit cost, rounded once to the nearest pico-dollar (BigInt). */
export function kiroPico(credits, creditCost) {
  const v = Math.round(credits * creditCost * 1e12);
  return Number.isFinite(v) ? BigInt(v) : 0n;
}

/** Dollars with two decimals from pico-dollars, rounded half up to the cent: `12.35`. */
export function formatDollars(pico) {
  const negative = pico < 0n;
  const abs = negative ? -pico : pico;
  const cents = (abs + PICO_PER_CENT / 2n) / PICO_PER_CENT;
  const whole = cents / 100n;
  const rest = String(cents % 100n).padStart(2, '0');
  return `${negative && cents > 0n ? '-' : ''}${whole}.${rest}`;
}

/** Pico-dollars as a plain number of dollars, for chart values and the dashboard (display only). */
export function picoToDollars(pico) {
  return Number(pico) / Number(PICO_PER_DOLLAR);
}

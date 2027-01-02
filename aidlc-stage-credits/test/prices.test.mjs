import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BUILT_IN_PRICES,
  PRICES_AS_OF,
  PRICE_ORIGIN,
  costPico,
  formatDollars,
  kiroPico,
  mergePrices,
  parsePrices,
  picoToDollars,
  priceFor,
} from '../src/prices.mjs';

const tokens = (input, output, w5, w1, read) => ({ input, output, cacheWrite5m: w5, cacheWrite1h: w1, cacheRead: read });
const full = { input: 1, output: 2, cache_write_5m: 3, cache_write_1h: 4, cache_read: 0.5 };

test('FR2.2/NFR1: a cost is exact in pico-dollars at 6 decimals', () => {
  const price = { input: 0.000001, output: 0.000002, cache_write_5m: 0, cache_write_1h: 0, cache_read: 0.123456 };
  // 3 tokens x 1 + 5 tokens x 2 + 7 tokens x 123456 (micro-dollars per million tokens, times tokens = pico-dollars)
  assert.equal(costPico(tokens(3, 5, 0, 0, 7), price), 3n * 1n + 5n * 2n + 7n * 123456n);
});

test('FR2.2: the built-in sonnet price gives the hand-worked figure', () => {
  const p = BUILT_IN_PRICES['claude-sonnet-4-5'];
  // 100*3 + 50*15 + 600*3.75 + 400*6 + 2000*0.3 = 6300 micro-dollars = 0.0063 dollars
  assert.equal(costPico(tokens(100, 50, 600, 400, 2000), p), 6300000000n);
});

test('FR2.3: the longest model prefix wins and an unknown or missing model has no price', () => {
  const table = mergePrices({}, { 'claude-a': full, 'claude-a-big': { ...full, input: 9 } });
  assert.equal(priceFor(table, 'claude-a-big-1').input, 9);
  assert.equal(priceFor(table, 'claude-a-small').input, 1);
  assert.equal(priceFor(table, 'other'), null);
  assert.equal(priceFor(table, undefined), null);
  assert.equal(priceFor(table, ''), null);
});

test('FR2.2: an unknown token kind adds nothing and BigInt sums stay exact past 9 million dollars', () => {
  assert.equal(costPico(tokens(null, 10, null, null, null), full), 20000000n);
  const big = costPico(tokens(4_000_000_000, 0, 0, 0, 0), { ...full, input: 3 });
  assert.equal(big, 12000000000000000n);
  assert.equal(formatDollars(big * 1000n), '12000000.00');
});

test('FR2.4: cents are rounded half up once, when shown', () => {
  assert.equal(formatDollars(5000000000n), '0.01'); // 0.005 dollars
  assert.equal(formatDollars(4999999999n), '0.00');
  assert.equal(formatDollars(1235000000000n), '1.24');
  assert.equal(formatDollars(0n), '0.00');
  assert.equal(formatDollars(1000000000000n), '1.00');
});

test('FR3.3: Kiro credits are converted once to pico-dollars', () => {
  assert.equal(kiroPico(12.4, 0.02), 248000000000n);
  assert.equal(kiroPico(0, 0.02), 0n);
  assert.equal(picoToDollars(kiroPico(10, 0.02)), 0.2);
});

test('FR2.1: parsePrices accepts a full entry and merges it per prefix over the built-in table', () => {
  const r = parsePrices({ 'claude-sonnet-4-5': { ...full, input: 3.5 }, 'my-model': full }, 'rates.json');
  assert.equal(r.error, undefined);
  const table = mergePrices(BUILT_IN_PRICES, r.prices);
  assert.equal(table['claude-sonnet-4-5'].input, 3.5);
  assert.equal(table['my-model'].output, 2);
  assert.deepEqual(table['claude-haiku-4-5'], BUILT_IN_PRICES['claude-haiku-4-5']);
});

test('FR2.5: bad prices entries are refused with file, prefix and field named', () => {
  const bad = (entry) => parsePrices(entry, 'rates.json').error;
  assert.match(bad({ 'm-1': { ...full, input: -1 } }), /Rates file rates\.json: prices "m-1" field input must be a number of zero or more with at most 6 decimals/);
  assert.match(bad({ 'm-1': { ...full, output: 0.1234567 } }), /field output/);
  assert.match(bad({ 'm-1': { ...full, cache_read: '1' } }), /field cache_read/);
  assert.match(bad({ 'm-1': { input: 1 } }), /field output is missing/);
  assert.match(bad({ 'm-1': { ...full, extra: 1 } }), /unknown field "extra"/);
  assert.match(bad({ 'm-1': 5 }), /prices "m-1" must be an object/);
  assert.match(bad([]), /prices must be an object/);
});

test('FR2.1: the table has a source and an as-of date', () => {
  assert.match(PRICES_AS_OF, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(PRICE_ORIGIN.asOf, PRICES_AS_OF);
  assert.match(PRICE_ORIGIN.url, /^aws\.amazon\.com\/bedrock\//);
  assert.match(PRICE_ORIGIN.source, /AWS Bedrock price list/);
  // A deliberate check of a few values from the AWS Bedrock price list (global rates, us-east-1):
  // an update of the table is a deliberate test change.
  assert.deepEqual(BUILT_IN_PRICES['claude-opus-4-5'], { input: 5, output: 25, cache_write_5m: 6.25, cache_write_1h: 10, cache_read: 0.5 });
  assert.deepEqual(BUILT_IN_PRICES['claude-haiku-4-5'], { input: 1, output: 5, cache_write_5m: 1.25, cache_write_1h: 2, cache_read: 0.1 });
  assert.deepEqual(BUILT_IN_PRICES['claude-opus-5-5'], { input: 4, output: 20, cache_write_5m: 5, cache_write_1h: 8, cache_read: 0.2 });
  assert.deepEqual(BUILT_IN_PRICES['claude-sonnet-5-6'], { input: 2, output: 10, cache_write_5m: 2.5, cache_write_1h: 4, cache_read: 0.1 });
});

test('Bedrock model names: a region profile, the anthropic prefix, an ARN and a version suffix find the same price', () => {
  const same = BUILT_IN_PRICES['claude-sonnet-4-5'];
  for (const m of [
    'claude-sonnet-4-5-20250929',
    'anthropic.claude-sonnet-4-5-20250929-v1:0',
    'us.anthropic.claude-sonnet-4-5-20250929-v1:0',
    'global.anthropic.claude-sonnet-4-5-20250929-v1:0',
    'eu.anthropic.claude-sonnet-4-5-20250929-v1:0',
    'arn:aws:bedrock:us-east-1:123456789012:inference-profile/us.anthropic.claude-sonnet-4-5-20250929-v1:0',
    'US.Anthropic.Claude-Sonnet-4-5-20250929-V1:0',
  ]) {
    assert.equal(priceFor(BUILT_IN_PRICES, m), same, m);
  }
  // the longest prefix still wins: opus 5 and opus 5.5 are different models
  assert.equal(priceFor(BUILT_IN_PRICES, 'us.anthropic.claude-opus-5-5-20260301-v1:0'), BUILT_IN_PRICES['claude-opus-5-5']);
  assert.equal(priceFor(BUILT_IN_PRICES, 'us.anthropic.claude-opus-5-20260101-v1:0'), BUILT_IN_PRICES['claude-opus-5']);
  assert.equal(priceFor(BUILT_IN_PRICES, 'us.anthropic.claude-unknown-9'), null);
});

test('the price table in the README is the built-in table, row for row', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const rows = new Map();
  for (const line of readme.split('\n')) {
    const m = /^\| `(claude-[a-z0-9-]+)` \| ([0-9.]+) \| ([0-9.]+) \| ([0-9.]+) \| ([0-9.]+) \| ([0-9.]+) \|$/.exec(line);
    if (m) rows.set(m[1], m.slice(2).map(Number));
  }
  assert.deepEqual([...rows.keys()].sort(), Object.keys(BUILT_IN_PRICES).sort(), 'the README lists every built-in prefix and no other');
  for (const [prefix, cells] of rows) {
    const p = BUILT_IN_PRICES[prefix];
    assert.deepEqual(cells, [p.input, p.output, p.cache_write_5m, p.cache_write_1h, p.cache_read], prefix);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRates } from '../src/rates.mjs';
test('money: hourly rate and currency are read, currency defaults to USD', () => {
  assert.deepEqual(parseRates('{"money":{"hourly_rate":85}}', 'x').money, { hourlyRate: 85, creditCost: 0.02, currency: 'USD' });
  assert.deepEqual(parseRates('{"money":{"hourly_rate":90.5,"currency":"eur"}}', 'x').money, { hourlyRate: 90.5, creditCost: 0.02, currency: 'EUR' });
});
test('money: bad values name the file and the field', () => {
  for (const bad of ['{"money":{"credit_cost":-1}}', '{"money":{"hourly_rate":0}}', '{"money":{"hourly_rate":5,"currency":"dollars"}}', '{"money":{"hourly_rate":5,"x":1}}', '{"money":5}']) {
    const r = parseRates(bad, 'x.json');
    assert.match(r.error, /Rates file x\.json: money/, bad);
  }
});
test('money: a file with only money keeps the other entries working', () => {
  const r = parseRates('{"money":{"hourly_rate":10}}', 'x');
  assert.deepEqual(r.rates, {});
});
test('money: credit_cost is read, and a money entry without hourly_rate is allowed', () => {
  assert.deepEqual(parseRates('{"money":{"credit_cost":0.04}}', 'x').money, { hourlyRate: null, creditCost: 0.04, currency: 'USD' });
});
test('prices: the reserved key is read, is not a scope, and a file with only it keeps the built-in hours', () => {
  const entry = { input: 1, output: 2, cache_write_5m: 3, cache_write_1h: 4, cache_read: 0.5 };
  const r = parseRates(JSON.stringify({ prices: { 'm-1': entry } }), 'x');
  assert.deepEqual(r.rates, {});
  assert.deepEqual(r.prices, { 'm-1': entry });
  const bad = parseRates(JSON.stringify({ prices: { 'm-1': { ...entry, cache_read: 0.0000001 } } }), 'x.json');
  assert.equal(bad.error, 'Rates file x.json: prices "m-1" field cache_read must be a number of zero or more with at most 6 decimals.');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAdjustments, clampMultiplier, parseAdjustments } from '../src/adjust.mjs';

const hours = () => ({
  rows: [
    { intent: 'i1', scope: 'default', level: null, stage: 'code-generation', manual: 10, actual: 4, saved: 6, noRate: false },
    { intent: 'i1', scope: 'default', level: null, stage: 'build-and-test', manual: 2, actual: 1, saved: 1, noRate: false },
  ],
  total: { manual: 12, actual: 5, saved: 7, noRateCount: 0, noComplexityCount: 1 },
});

test('FR2.2: a valid file is parsed and basis is dropped', () => {
  const text = '{"format_version":1,"intents":{"i1":{"code-generation":{"multiplier":1.5,"basis":["a/b.md"]}}}}';
  const r = parseAdjustments(text, 'a.json');
  assert.deepEqual(r.adjustments.get('i1').get('code-generation'), { multiplier: 1.5 });
});

test('FR2.5: invalid JSON, wrong version and a non-number multiplier are refused with names', () => {
  assert.match(parseAdjustments('{oops', 'a.json').error, /a\.json is not valid JSON/);
  assert.match(parseAdjustments('{"format_version":2,"intents":{}}', 'a.json').error, /format_version must be 1/);
  const bad = '{"format_version":1,"intents":{"i1":{"code-generation":{"multiplier":"x"}}}}';
  assert.match(parseAdjustments(bad, 'a.json').error, /a\.json.*intent "i1", stage "code-generation".*multiplier/);
  const zero = '{"format_version":1,"intents":{"i1":{"s":{"multiplier":0}}}}';
  assert.match(parseAdjustments(zero, 'a.json').error, /multiplier must be a positive number/);
  const extra = '{"format_version":1,"intents":{"i1":{"s":{"multiplier":1,"text":"x"}}}}';
  assert.match(parseAdjustments(extra, 'a.json').error, /unknown key "text"/);
});

test('FR3.1: multiplier boundaries 0.25 and 4.0 stand; 0.1 and 5 are limited', () => {
  assert.deepEqual(clampMultiplier(0.25), { multiplier: 0.25, clamped: false });
  assert.deepEqual(clampMultiplier(4), { multiplier: 4, clamped: false });
  assert.deepEqual(clampMultiplier(0.1), { multiplier: 0.25, clamped: true });
  assert.deepEqual(clampMultiplier(5), { multiplier: 4, clamped: true });
});

test('FR1.2/FR2.3: with no entry (or no file) the adjusted figure equals the rate-table figure', () => {
  for (const adj of [null, new Map()]) {
    const r = applyAdjustments(hours(), adj);
    assert.deepEqual(r.rows.map((x) => [x.multiplier, x.adjManual, x.adjSaved]), [[1, 10, 6], [1, 2, 1]]);
    assert.equal(r.total.adjManual, 12);
    assert.equal(r.total.adjSaved, 7);
    assert.equal(r.total.clampedCount, 0);
  }
});

test('FR2.4/FR3.2: adjusted manual and saved hours are computed; the rate-table figures stay', () => {
  const adj = new Map([['i1', new Map([['code-generation', { multiplier: 1.5 }], ['build-and-test', { multiplier: 10 }]])]]);
  const r = applyAdjustments(hours(), adj);
  assert.equal(r.rows[0].adjManual, 15);
  assert.equal(r.rows[0].adjSaved, 11);
  assert.equal(r.rows[0].manual, 10);
  assert.equal(r.rows[1].multiplier, 4);
  assert.equal(r.rows[1].clamped, true);
  assert.equal(r.total.adjManual, 23);
  assert.equal(r.total.adjSaved, 18);
  assert.equal(r.total.clampedCount, 1);
});

test('FR2.6: an entry for an unknown stage or intent gives a warning', () => {
  const adj = new Map([
    ['i1', new Map([['nope', { multiplier: 2 }]])],
    ['zz', new Map([['code-generation', { multiplier: 2 }]])],
  ]);
  const r = applyAdjustments(hours(), adj);
  assert.equal(r.warnings.length, 2);
  assert.match(r.warnings[0], /intent i1, stage nope/);
  assert.match(r.warnings[1], /intent zz/);
});

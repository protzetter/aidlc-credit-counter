import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILT_IN_RATES, STAGES, builtInCounts, hoursTable, parseRates, resolveHours } from '../src/rates.mjs';

const rates = (obj) => {
  const r = parseRates(JSON.stringify(obj), 'x.json');
  assert.ok(!r.error, r.error);
  return r.rates;
};
const row = (t, stage) => t.rows.find((r) => r.stage === stage);

test('FR5 regression: hoursTable lists every stage of STAGES in order with the hours resolveHours gives', () => {
  const t = hoursTable(BUILT_IN_RATES, 'poc');
  assert.equal(t.scope, 'poc');
  assert.equal(t.entryExists, true);
  const all = [...t.rows.map((r) => r.stage), ...t.zeroStages];
  assert.deepEqual(STAGES.filter((s) => all.includes(s)), STAGES);
  assert.deepEqual(t.rows.map((r) => r.stage), STAGES.filter((s) => t.rows.some((r) => r.stage === s)));
  for (const r of t.rows) {
    for (const level of ['small', 'medium', 'large']) assert.equal(r[level], resolveHours(BUILT_IN_RATES, 'poc', r.stage, level).hours, `${r.stage} ${level}`);
  }
  // the built-in small is half and large is double the medium hours
  assert.deepEqual(
    [row(t, 'code-generation').small, row(t, 'code-generation').medium, row(t, 'code-generation').large],
    [22.4, 44.8, 89.6],
  );
  assert.deepEqual(t.zeroStages, ['workspace-scaffold', 'workspace-detection', 'state-init']);
  assert.deepEqual(t.noRateStages, []);
  // the built-in table has an own figure for every listed stage: nothing is marked
  assert.ok(t.rows.every((r) => !r.fromDefault.small && !r.fromDefault.medium && !r.fromDefault.large));
});

test('FR5.3: the fallback chain: level value, level default, scope value, scope default, default scope', () => {
  const r = rates({
    s: {
      default: 5,
      stages: { alpha: 7 },
      levels: { large: { default: 9, stages: { alpha: 11 } }, small: { stages: { 'user-stories': 1 } } },
    },
    default: { default: 2, stages: { 'domain-design': 3 } },
  });
  const t = hoursTable(r, 's');
  // a stage with its own figure at every level
  const a = hoursTable({ ...r, s: { ...r.s, stages: { ...r.s.stages, 'user-stories': 4, 'code-generation': 6 } } }, 's');
  assert.deepEqual([row(a, 'user-stories').small, row(a, 'user-stories').medium, row(a, 'user-stories').large], [1, 4, 9]);
  // small: own stage figure, medium: the scope's own stage figure, large: the large default (no stage figure)
  assert.deepEqual(row(a, 'user-stories').fromDefault, { small: false, medium: false, large: true });
  // a stage the scope does not list: the scope's default (5), the large default (9)
  assert.deepEqual([row(t, 'feasibility').small, row(t, 'feasibility').medium, row(t, 'feasibility').large], [5, 5, 9]);
  assert.deepEqual(row(t, 'feasibility').fromDefault, { small: true, medium: true, large: true });
  assert.equal(row(t, 'domain-design').medium, 5);
});

test('FR5.3: a scope with no entry shows the default scope table and says so; a missing default gives no rate', () => {
  const r = rates({ default: { default: 2, stages: { 'code-generation': 8 } } });
  const t = hoursTable(r, 'unknown');
  assert.equal(t.entryExists, false);
  assert.equal(row(t, 'code-generation').medium, 8);
  assert.equal(row(t, 'feasibility').medium, 2);
  assert.ok(t.rows.every((x) => x.fromDefault.medium === true));
  const none = hoursTable(rates({ poc: { default: 1 } }), 'other');
  assert.equal(none.rows.length, 0);
  assert.equal(none.zeroStages.length, STAGES.length);
  assert.deepEqual(none.noRateStages, STAGES);
});

test('FR5.3: a scope with only a default marks every stage as coming from it', () => {
  const t = hoursTable(rates({ s: { default: 3 }, default: { default: 1 } }), 's');
  assert.equal(t.rows.length, STAGES.length);
  assert.ok(t.rows.every((x) => x.small === 3 && x.medium === 3 && x.large === 3));
  assert.ok(t.rows.every((x) => x.fromDefault.small && x.fromDefault.medium && x.fromDefault.large));
});

test('FR5.3: a scope where every stage is 0 has no rows and lists the stages in zeroStages', () => {
  const t = hoursTable(rates({ z: { default: 0 }, default: { default: 0 } }), 'z');
  assert.deepEqual(t.rows, []);
  assert.deepEqual(t.zeroStages, STAGES);
  assert.deepEqual(t.noRateStages, []);
});

test('FR5.4: each scope gets its own table; the function is pure', () => {
  const before = JSON.stringify(BUILT_IN_RATES);
  const a = hoursTable(BUILT_IN_RATES, 'express');
  const b = hoursTable(BUILT_IN_RATES, 'refactor');
  assert.notDeepEqual(a.rows, b.rows);
  assert.deepEqual(a, hoursTable(BUILT_IN_RATES, 'express'));
  assert.equal(JSON.stringify(BUILT_IN_RATES), before);
});

test('FR6/D5: builtInCounts is computed from the built-in table', () => {
  const c = builtInCounts();
  assert.equal(c.stages, STAGES.length);
  assert.deepEqual(c.scopes, Object.keys(BUILT_IN_RATES));
  assert.deepEqual([...c.scopes].sort(), ['default', 'express', 'poc', 'refactor']);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { filterIntents, progressLabel, sortIntents, stageMarks, stateLabel, timelineBars } from '../src/model.js';

const prog = (done, total) => ({ available: true, done, total, percent: Math.round((done / total) * 100), complete: done === total });
const intents = [
  { intent: '261201-bravo', scope: 'mvp', level: 'high', credits: 5, saved: 1, progress: prog(2, 4) },
  { intent: '261202-alpha', scope: 'express', level: null, credits: 9, saved: -2, progress: { available: false } },
  { intent: '261203-charlie', scope: 'express', level: 'low', credits: 1, saved: 7, progress: prog(4, 4) },
];
const names = (list) => list.map((i) => i.intent.slice(7));

test('FR2.2: sort by name, credits, saved and progress in both directions; filter by name', () => {
  assert.deepEqual(names(sortIntents(intents, 'name', 'asc')), ['alpha', 'bravo', 'charlie']);
  assert.deepEqual(names(sortIntents(intents, 'name', 'desc')), ['charlie', 'bravo', 'alpha']);
  assert.deepEqual(names(sortIntents(intents, 'credits', 'desc')), ['alpha', 'bravo', 'charlie']);
  assert.deepEqual(names(sortIntents(intents, 'saved', 'asc')), ['alpha', 'bravo', 'charlie']);
  assert.deepEqual(names(sortIntents(intents, 'progress', 'desc')), ['charlie', 'bravo', 'alpha']);
  assert.deepEqual(names(sortIntents(intents, 'progress', 'asc')), ['alpha', 'bravo', 'charlie']);
  assert.equal(intents[0].intent, '261201-bravo', 'the input is not changed');
  assert.deepEqual(names(filterIntents(intents, 'CHAR')), ['charlie']);
  assert.deepEqual(names(filterIntents(intents, 'express')), ['alpha', 'charlie']);
  assert.equal(filterIntents(intents, '  ').length, 3);
  assert.equal(filterIntents(intents, 'zzz').length, 0);
});

test('FR3.2/FR3.3: progress label, state words and the missing-progress label', () => {
  assert.equal(progressLabel(prog(3, 7)), '3 of 7 stages');
  assert.equal(progressLabel(prog(7, 7)), 'complete');
  assert.equal(progressLabel({ available: false }), 'progress not available');
  assert.equal(progressLabel(undefined), 'progress not available');
  assert.equal(stateLabel('done'), 'done');
  assert.equal(stateLabel('current'), 'in progress');
  assert.equal(stateLabel('current', 'awaiting approval'), 'awaiting approval');
  assert.equal(stateLabel('planned'), 'planned');
});

test('FR4.2: stage marks show no rate and a limited multiplier; the timeline bars span the windows', () => {
  assert.deepEqual(stageMarks({ noRate: true, clamped: true }), ['no rate', 'limited']);
  assert.deepEqual(stageMarks({ noRate: true, clamped: false }), ['no rate']);
  assert.deepEqual(stageMarks({ noRate: false, clamped: false }), []);
  const t = timelineBars([
    { stage: 'b', start: '2026-01-01T11:00:00.000Z', end: '2026-01-01T12:00:00.000Z' },
    { stage: 'a', start: '2026-01-01T10:00:00.000Z', end: '2026-01-01T11:00:00.000Z' },
  ]);
  assert.deepEqual(t.rows.map((r) => r.stage), ['a', 'b']);
  assert.equal(t.rows[0].bars[0].left, 0);
  assert.equal(t.rows[1].bars[0].left, 50);
  assert.equal(t.rows[1].bars[0].width, 50);
  assert.deepEqual(timelineBars([]), { start: null, end: null, rows: [] });
});

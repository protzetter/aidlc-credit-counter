import test from 'node:test';
import assert from 'node:assert/strict';
import { stageIdleMs } from '../src/lib.mjs';
import { stageElapsedHours } from '../src/intents.mjs';
import { parseStageWindows } from '../src/lib.mjs';
const ev = (t, event, stage) => `## x\n**Timestamp**: ${t}\n**Event**: ${event}\n${stage ? `**Stage**: ${stage}\n` : ''}\n`;
const MIN = 60000;
test('idle: the wait at an approval gate is excluded, short gaps stay', () => {
  const text =
    ev('2026-01-01T08:00:00Z', 'STAGE_STARTED', 's') +
    ev('2026-01-01T08:05:00Z', 'ARTIFACT_CREATED') +
    ev('2026-01-01T08:10:00Z', 'STAGE_AWAITING_APPROVAL', 's') +
    ev('2026-01-01T09:10:00Z', 'HUMAN_TURN') +
    ev('2026-01-01T09:11:00Z', 'STAGE_COMPLETED', 's');
  assert.equal(stageIdleMs(text).get('s'), 60 * MIN);
  const h = stageElapsedHours(parseStageWindows(text), stageIdleMs(text)).get('s');
  assert.ok(Math.abs(h - 11 / 60) < 1e-9);
});
test('idle: a pause of 15 minutes or more before a person message is excluded, a shorter one is not', () => {
  const text =
    ev('2026-01-01T08:00:00Z', 'STAGE_STARTED', 's') +
    ev('2026-01-01T08:10:00Z', 'ARTIFACT_CREATED') +
    ev('2026-01-01T08:30:00Z', 'HUMAN_TURN') +
    ev('2026-01-01T08:40:00Z', 'ARTIFACT_CREATED') +
    ev('2026-01-01T08:45:00Z', 'HUMAN_TURN') +
    ev('2026-01-01T08:46:00Z', 'STAGE_COMPLETED', 's');
  assert.equal(stageIdleMs(text).get('s'), 20 * MIN);
});
test('idle: three hours of silence is excluded whatever ended it; a long agent run under that is kept', () => {
  const text =
    ev('2026-01-01T08:00:00Z', 'STAGE_STARTED', 's') +
    ev('2026-01-01T09:00:00Z', 'SUBAGENT_COMPLETED') +
    ev('2026-01-01T13:00:00Z', 'ARTIFACT_UPDATED') +
    ev('2026-01-01T13:01:00Z', 'STAGE_COMPLETED', 's');
  assert.equal(stageIdleMs(text).get('s'), 240 * MIN);
});
test('idle: a still-open stage that awaits approval does not count the time until now', () => {
  const text = ev('2026-01-01T08:00:00Z', 'STAGE_STARTED', 's') + ev('2026-01-01T08:30:00Z', 'STAGE_AWAITING_APPROVAL', 's');
  const now = Date.parse('2026-01-01T12:30:00Z');
  const h = stageElapsedHours(parseStageWindows(text, now), stageIdleMs(text, now)).get('s');
  assert.ok(Math.abs(h - 0.5) < 1e-9);
});
test('idle: no events inside a window means no idle time, and hours never go below 0', () => {
  assert.equal(stageElapsedHours([{ stage: 's', start: 0, end: 3600000 }], new Map([['s', 7200000]])).get('s'), 0);
  assert.equal(stageIdleMs('').size, 0);
});

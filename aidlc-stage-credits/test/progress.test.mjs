import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseStatePlan, readIntentProgress } from '../src/progress.mjs';

const state = (lines) => `# AI-DLC State Tracking\n\n## Stage Progress\n\n### INITIALIZATION PHASE\n- [x] workspace-scaffold — EXECUTE\n- [x] state-init — EXECUTE\n\n${lines.join('\n')}\n`;

test('FR3.1: counts done and planned stages, percent; bootstrap and SKIP are left out, [S] counts as done', () => {
  const p = parseStatePlan(
    state([
      '- [x] reverse-engineering — EXECUTE',
      '- [S] requirements-analysis — EXECUTE',
      '- [ ] user-stories — SKIP',
      '- [-] code-generation — EXECUTE',
      '- [ ] build-and-test – EXECUTE',
    ]),
  );
  assert.equal(p.available, true);
  assert.deepEqual(
    p.planned.map((s) => [s.stage, s.state]),
    [
      ['reverse-engineering', 'done'],
      ['requirements-analysis', 'done'],
      ['code-generation', 'current'],
      ['build-and-test', 'planned'],
    ],
  );
  assert.equal(p.done, 2);
  assert.equal(p.total, 4);
  assert.equal(p.percent, 50);
  assert.equal(p.complete, false);
});

test('FR3.2: the current stage carries its state word; a complete intent has no current stage', () => {
  const words = { '-': 'in progress', '?': 'awaiting approval', R: 'revising' };
  for (const [box, label] of Object.entries(words)) {
    const p = parseStatePlan(state(['- [x] a — EXECUTE', `- [${box}] b — EXECUTE`, '- [ ] c — EXECUTE']));
    assert.deepEqual(p.current, { stage: 'b', state: 'current', label });
    assert.equal(p.percent, 33);
  }
  const done = parseStatePlan(state(['- [x] a — EXECUTE', '- [x] b — EXECUTE']));
  assert.equal(done.complete, true);
  assert.equal(done.current, null);
  assert.equal(done.percent, 100);
});

test('FR3.3: a missing, empty or stage-less state file gives available:false', () => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'asc-progress-')));
  try {
    assert.deepEqual(readIntentProgress(base, 'default', 'nope'), { available: false });
    mkdirSync(join(base, 'aidlc', 'spaces', 'default', 'intents', 'i-1'), { recursive: true });
    writeFileSync(join(base, 'aidlc', 'spaces', 'default', 'intents', 'i-1', 'aidlc-state.md'), '');
    assert.deepEqual(readIntentProgress(base, 'default', 'i-1'), { available: false });
    writeFileSync(
      join(base, 'aidlc', 'spaces', 'default', 'intents', 'i-1', 'aidlc-state.md'),
      state(['- [x] a — EXECUTE']),
    );
    assert.equal(readIntentProgress(base, 'default', 'i-1').percent, 100);
    assert.deepEqual(parseStatePlan(undefined), { available: false });
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

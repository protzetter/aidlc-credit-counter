import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BOOTSTRAP_STAGES, DEFAULT_LIMITS, complexityPoints, levelFor } from '../src/complexity.mjs';
import { readRequirementIdCount } from '../src/project.mjs';

const w = (...stages) => stages.map((stage) => ({ stage, start: 0, end: 1 }));

test('FR1.2: points are distinct stages without bootstrap stages plus requirement IDs', () => {
  assert.deepEqual(BOOTSTRAP_STAGES, ['workspace-scaffold', 'workspace-detection', 'state-init']);
  const windows = w('workspace-scaffold', 'workspace-detection', 'state-init', 'a', 'b', 'a');
  assert.equal(complexityPoints(windows, 0), 2);
  assert.equal(complexityPoints(windows, 30), 32);
});

test('FR1.3: levels at the limits 20, 21, 45 and 46; custom limits apply', () => {
  assert.deepEqual(DEFAULT_LIMITS, { small_max: 20, medium_max: 45 });
  assert.deepEqual([20, 21, 45, 46].map((p) => levelFor(p, DEFAULT_LIMITS)), ['small', 'medium', 'medium', 'large']);
  assert.equal(levelFor(10, { small_max: 5, medium_max: 8 }), 'large');
});

test('FR1.4: a missing, unreadable or empty traceability.json gives no complexity; no setter exists', () => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'asc-cx-')));
  try {
    const dir = join(base, 'aidlc', 'spaces', 'default', 'intents', 'i', 'inception', 'requirements-analysis');
    assert.equal(readRequirementIdCount(base, 'default', 'i'), null);
    mkdirSync(dir, { recursive: true });
    const file = join(dir, 'traceability.json');
    writeFileSync(file, '{oops');
    assert.equal(readRequirementIdCount(base, 'default', 'i'), null);
    writeFileSync(file, JSON.stringify({ ids: [] }));
    assert.equal(readRequirementIdCount(base, 'default', 'i'), null);
    writeFileSync(file, JSON.stringify({ stage: 'x' }));
    assert.equal(readRequirementIdCount(base, 'default', 'i'), null);
    writeFileSync(file, JSON.stringify({ ids: [{ id: 'FR1' }, { id: 'FR1.1' }, { id: 'NFR1' }] }));
    assert.equal(readRequirementIdCount(base, 'default', 'i'), 3);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

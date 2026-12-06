import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAdjustments,
  clampMultiplier,
  extractReply,
  mergeAdjustments,
  parseAdjustments,
  serializeAdjustments,
} from '../src/adjust.mjs';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeAdjustments } from '../src/project.mjs';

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

test('FR2.6: an entry for an intent of the space that is not in this run (left out by --intent) gives no warning', () => {
  const adj = new Map([
    ['other', new Map([['code-generation', { multiplier: 2 }]])],
    ['zz', new Map([['code-generation', { multiplier: 2 }]])],
  ]);
  const r = applyAdjustments(hours(), adj, ['i1', 'other']);
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /intent zz/);
  assert.deepEqual(r.rows.map((x) => x.multiplier), [1, 1]);
});

// ---- adjust command: reply reading, merging and writing (FR3.4, FR3.5, FR5.1, FR5.2, NFR2) ----

const ASKED = new Map([['i1', ['code-generation', 'build-and-test']]]);
const REPLY = { i1: { 'code-generation': { multiplier: 1.5, basis: ['big plan'] } } };

test('FR3.4: a plain, a fenced and a prose-wrapped reply are all read', () => {
  const json = JSON.stringify(REPLY);
  for (const text of [json, `\`\`\`json\n${json}\n\`\`\``, `Here {not json} you go: ${json}\nThanks!`]) {
    const r = extractReply(text, ASKED);
    assert.deepEqual(r.entries.get('i1').get('code-generation'), { multiplier: 1.5, basis: ['big plan'] });
  }
});

test('FR3.5: an unusable reply gives a message naming the problem', () => {
  const bad = (reply) => extractReply(typeof reply === 'string' ? reply : JSON.stringify(reply), ASKED).error;
  assert.match(bad('no json here'), /no JSON object/);
  assert.match(bad({ i1: { 'no-such-stage': { multiplier: 1 } } }), /stage "no-such-stage".*not asked/);
  assert.match(bad({ other: { 'code-generation': { multiplier: 1 } } }), /intent "other".*not asked/);
  for (const m of [0, -1, 'x', null]) {
    assert.match(bad({ i1: { 'code-generation': { multiplier: m } } }), /multiplier must be a positive number/);
  }
  assert.match(bad({ i1: { 'code-generation': { multiplier: 1, basis: [1] } } }), /basis must be a list of text/);
  assert.match(bad({}), /no stage multiplier/);
});

test('FR3.5: an out-of-range multiplier is accepted and limited and marked later', () => {
  const r = extractReply(JSON.stringify({ i1: { 'code-generation': { multiplier: 9, basis: [] } } }), ASKED);
  assert.equal(r.entries.get('i1').get('code-generation').multiplier, 9);
  const out = applyAdjustments(hours(), r.entries);
  assert.equal(out.rows[0].multiplier, 4);
  assert.equal(out.rows[0].clamped, true);
});

test('FR5.1: merging replaces covered stages and keeps every other entry and intent', () => {
  const existing = parseAdjustments(
    '{"format_version":1,"intents":{"i1":{"code-generation":{"multiplier":3,"basis":["old"]},"build-and-test":{"multiplier":2}},"i0":{"x":{"multiplier":0.5,"basis":["hand"]}}}}',
    'a.json',
    { keepBasis: true },
  ).adjustments;
  const computed = extractReply(JSON.stringify(REPLY), ASKED).entries;
  const merged = mergeAdjustments(existing, computed);
  assert.deepEqual(merged.get('i1').get('code-generation'), { multiplier: 1.5, basis: ['big plan'] });
  assert.deepEqual(merged.get('i1').get('build-and-test'), { multiplier: 2 });
  assert.deepEqual(merged.get('i0').get('x'), { multiplier: 0.5, basis: ['hand'] });
  assert.equal(existing.get('i1').get('code-generation').multiplier, 3, 'the input is not changed');
  assert.equal(mergeAdjustments(null, computed).get('i1').size, 1);
});

test('FR5.2/NFR2: the file text has a fixed order and is identical for the same input', () => {
  const a = new Map([
    ['i2', new Map([['b', { multiplier: 1, basis: [] }]])],
    ['i1', new Map([['z', { multiplier: 2, basis: ['r'] }], ['a', { multiplier: 1 }]])],
  ]);
  const text = serializeAdjustments(a);
  assert.equal(text, serializeAdjustments(new Map([...a].reverse())));
  assert.ok(text.indexOf('"i1"') < text.indexOf('"i2"') && text.indexOf('"a"') < text.indexOf('"z"'));
  assert.ok(text.indexOf('"multiplier": 2') < text.indexOf('"basis"'));
  assert.equal(text.endsWith('}\n'), true);
  assert.equal(parseAdjustments(text, 'x').error, undefined);
});

test('FR5.2: the file is written in one step and a failed write leaves the old file whole', (t) => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'asc-adj-')));
  try {
    const file = join(dir, 'sub', 'adj.json');
    assert.deepEqual(writeAdjustments(file, 'one\n'), {});
    assert.equal(readFileSync(file, 'utf8'), 'one\n');
    assert.deepEqual(readdirSync(join(dir, 'sub')), ['adj.json']);
    if (typeof process.getuid === 'function' && process.getuid() === 0) return t.skip('root can write anywhere');
    chmodSync(join(dir, 'sub'), 0o555);
    const r = writeAdjustments(file, 'two\n');
    chmodSync(join(dir, 'sub'), 0o755);
    assert.match(r.error, /^Cannot write /);
    assert.equal(readFileSync(file, 'utf8'), 'one\n');
    assert.deepEqual(readdirSync(join(dir, 'sub')), ['adj.json']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

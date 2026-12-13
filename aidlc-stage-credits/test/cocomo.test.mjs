import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_COCOMO,
  EFFORT_MULTIPLIERS,
  RATINGS,
  SCALE_FACTORS,
  allocateCocomo,
  cocomoHours,
  parseCocomo,
} from '../src/cocomo.mjs';

const near = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} is not near ${b}`);

test('FR1.3 / NFR6: nominal scale factors sum to 18.97 and every multiplier is 1.00', () => {
  const sum = RATINGS.indexOf('nominal');
  near(Object.values(SCALE_FACTORS).reduce((s, t) => s + t[sum], 0), 18.97, 1e-9);
  for (const t of Object.values(EFFORT_MULTIPLIERS)) assert.equal(t[sum], 1);
  assert.equal(DEFAULT_COCOMO.a, 2.94);
  assert.equal(DEFAULT_COCOMO.hoursPerPersonMonth, 152);
});

test('NFR6: published values of a few entries are pinned', () => {
  assert.deepEqual(SCALE_FACTORS.PREC, [6.2, 4.96, 3.72, 2.48, 1.24, 0]);
  assert.deepEqual(EFFORT_MULTIPLIERS.CPLX, [0.73, 0.87, 1, 1.17, 1.34, 1.74]);
  assert.deepEqual(EFFORT_MULTIPLIERS.RELY, [0.82, 0.92, 1, 1.1, 1.26, null]);
  assert.deepEqual(EFFORT_MULTIPLIERS.TIME, [null, null, 1, 1.11, 1.29, 1.63]);
  assert.deepEqual(EFFORT_MULTIPLIERS.SITE, [1.22, 1.09, 1, 0.93, 0.86, 0.8]);
});

test('FR1.2 / NFR6: 10 KLOC all nominal gives about 36.99 person-months and 5,622 hours', () => {
  const b = 0.91 + 0.01 * 18.97;
  near(b, 1.0997, 1e-9);
  const hours = cocomoHours(10000);
  near(hours, 5622, 2);
  near(hours / 152, 36.99, 0.02);
});

test('FR1.2 / FR3.2: overrides change the result as the formula says', () => {
  const base = cocomoHours(10000);
  const a = parseCocomo({ a: 5.88 }, 'r.json').settings;
  near(cocomoHours(10000, a) / base, 2, 1e-9);
  const h = parseCocomo({ hours_per_person_month: 76 }, 'r.json').settings;
  near(cocomoHours(10000, h) / base, 0.5, 1e-9);
  const m = parseCocomo({ multipliers: { CPLX: 'high' } }, 'r.json').settings;
  near(cocomoHours(10000, m) / base, 1.17, 1e-9);
  const s = parseCocomo({ scale: { PREC: 'low' } }, 'r.json').settings;
  const b2 = 0.91 + 0.01 * (18.97 - 3.72 + 4.96);
  near(cocomoHours(10000, s) / base, Math.pow(10, b2 - 1.0997), 1e-9);
});

test('FR3.3: unset fields take the defaults', () => {
  assert.deepEqual(parseCocomo({}, 'r.json').settings, DEFAULT_COCOMO);
});

test('FR1.4: zero or no lines have no value, never 0', () => {
  assert.equal(cocomoHours(0), null);
  assert.equal(cocomoHours(undefined), null);
  assert.equal(cocomoHours(null), null);
  assert.ok(cocomoHours(1) > 0);
});

test('NFR2: the same input gives the same output twice', () => {
  assert.equal(cocomoHours(437), cocomoHours(437));
});

test('FR3.5: every refusal names the file and the field', () => {
  const bad = (obj, part) => {
    const r = parseCocomo(obj, 'r.json');
    assert.ok(r.error, JSON.stringify(obj));
    assert.ok(r.error.includes('r.json'), r.error);
    assert.ok(r.error.includes(part), r.error);
  };
  bad({ foo: 1 }, 'foo');
  bad({ scale: { XXXX: 'low' } }, 'cocomo.scale.XXXX');
  bad({ multipliers: { XXXX: 'low' } }, 'cocomo.multipliers.XXXX');
  bad({ scale: { PREC: 'huge' } }, 'cocomo.scale.PREC');
  bad({ multipliers: { RELY: 3 } }, 'cocomo.multipliers.RELY');
  bad({ scale: [] }, 'cocomo.scale');
  bad({ multipliers: 'x' }, 'cocomo.multipliers');
  bad({ a: 0 }, 'cocomo.a');
  bad({ a: -1 }, 'cocomo.a');
  bad({ a: 'x' }, 'cocomo.a');
  bad({ hours_per_person_month: 0 }, 'cocomo.hours_per_person_month');
  const r = parseCocomo({ multipliers: { RELY: 'extra_high' } }, 'r.json');
  assert.equal(r.error, 'Rates file r.json: cocomo.multipliers.RELY has no value for rating "extra_high".');
  assert.ok(parseCocomo(5, 'r.json').error);
});

// ---- size of a stage ----
import { stageCodeLines } from '../src/changes.mjs';
import { stageSizes } from '../src/intents.mjs';
import { BUILT_IN_RATES, loadRates, parseRates } from '../src/rates.mjs';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = '/proj';
const T = (s) => Date.parse(s);
const W = [
  { timestamp: T('2026-01-01T10:01:00Z'), path: '/proj/src/a.js', added: 30, removed: 0 },
  { timestamp: T('2026-01-01T10:02:00Z'), path: '/proj/src/a.js', added: 5, removed: 2 },
  { timestamp: T('2026-01-01T10:03:00Z'), path: '/proj/test/a.test.js', added: 10, removed: 0 },
  { timestamp: T('2026-01-01T10:04:00Z'), path: '/proj/README.md', added: 4, removed: 0 },
  { timestamp: T('2026-01-01T10:05:00Z'), path: '/proj/aidlc/x.md', added: 99, removed: 0 },
  { timestamp: T('2026-01-01T10:06:00Z'), path: '/proj/.kiro/x.md', added: 99, removed: 0 },
  { timestamp: T('2026-01-01T10:07:00Z'), path: '/proj/.git/x', added: 99, removed: 0 },
  { timestamp: T('2026-01-01T12:00:00Z'), path: '/proj/src/late.js', added: 77, removed: 0 },
];
const WIN = [{ start: T('2026-01-01T10:00:00Z'), end: T('2026-01-01T11:00:00Z') }];

test('FR2.1: lines added are summed over the files written in the stage windows; tests and docs count, excluded folders do not', () => {
  assert.equal(stageCodeLines(W, WIN, ROOT), 30 + 5 + 10 + 4);
});

test('FR2.2: a stage with no writes in its windows has no size (and no figure)', () => {
  assert.equal(stageCodeLines(W, [{ start: T('2026-01-02T00:00:00Z'), end: T('2026-01-02T01:00:00Z') }], ROOT), 0);
  assert.equal(stageCodeLines([], WIN, ROOT), 0);
  assert.equal(cocomoHours(stageCodeLines([], WIN, ROOT)), null);
});

test('FR2.1/FR4.4: sizes are per intent and stage; with no writes every stage has size 0', () => {
  const ev = (ts, event, stage) => `**Timestamp**: ${ts}\n**Event**: ${event}\n**Stage**: ${stage}\n`;
  const text = [
    ev('2026-01-01T10:00:00Z', 'STAGE_STARTED', 'alpha'),
    ev('2026-01-01T11:00:00Z', 'STAGE_COMPLETED', 'alpha'),
    ev('2026-01-01T11:30:00Z', 'STAGE_STARTED', 'beta'),
    ev('2026-01-01T12:30:00Z', 'STAGE_COMPLETED', 'beta'),
  ].join('\n---\n');
  const sizes = stageSizes([{ intent: 'i', text }], W, ROOT);
  assert.equal(sizes.get('i').get('alpha'), 49);
  assert.equal(sizes.get('i').get('beta'), 77);
  const none = stageSizes([{ intent: 'i', text }], [], ROOT);
  assert.equal(none.get('i').get('alpha'), 0);
});

// ---- rates file ----
function tmpDir() {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'asc-cocomo-')));
  return { base, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}
function putFile(file, text) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
}

test('FR3.1/FR3.3/FR3.4: cocomo block read; defaults without one; project file and --rates-file replace each other', () => {
  const t = tmpDir();
  try {
    assert.deepEqual(loadRates({ projectDir: join(t.base, 'none') }).cocomo, DEFAULT_COCOMO);
    putFile(join(t.base, 'aidlc', 'stage-credits-rates.json'), JSON.stringify({ default: { default: 1 }, cocomo: { a: 4 } }));
    putFile(join(t.base, 'o.json'), JSON.stringify({ default: { default: 2 } }));
    putFile(join(t.base, 'p.json'), JSON.stringify({ default: { default: 2 }, cocomo: { hours_per_person_month: 100 } }));
    assert.equal(loadRates({ projectDir: t.base }).cocomo.a, 4);
    // --rates-file without a block: the defaults, not the project file's block
    assert.deepEqual(loadRates({ projectDir: t.base, ratesFile: 'o.json' }).cocomo, DEFAULT_COCOMO);
    const p = loadRates({ projectDir: t.base, ratesFile: 'p.json' }).cocomo;
    assert.equal(p.hoursPerPersonMonth, 100);
    assert.equal(p.a, 2.94);
  } finally {
    t.cleanup();
  }
});

test('FR3.4: a file with only cocomo keeps the built-in hours rates; other files behave as before', () => {
  const t = tmpDir();
  try {
    putFile(join(t.base, 'aidlc', 'stage-credits-rates.json'), JSON.stringify({ cocomo: { a: 4 } }));
    const only = loadRates({ projectDir: t.base });
    assert.equal(only.rates, BUILT_IN_RATES);
    assert.equal(only.cocomo.a, 4);
    putFile(join(t.base, 'aidlc', 'stage-credits-rates.json'), JSON.stringify({ x: { default: 9 } }));
    assert.deepEqual(loadRates({ projectDir: t.base }).rates, { x: { default: 9 } });
    assert.equal(parseRates('{"cocomo":{}}', 'r.json').error, undefined);
  } finally {
    t.cleanup();
  }
});

test('FR3.5: a bad cocomo block is a rates file error that names the file and the field', () => {
  const r = parseRates('{"cocomo":{"multipliers":{"RELY":"extra_high"}}}', 'r.json');
  assert.equal(r.error, 'Rates file r.json: cocomo.multipliers.RELY has no value for rating "extra_high".');
  assert.match(parseRates('{"cocomo":{"a":-1}}', 'r.json').error, /r\.json: cocomo\.a/);
});

test('FR2.3 / FR2.4: one run on the total lines, split by share of lines, shares add up to the figure', () => {
  const r = allocateCocomo(new Map([['a', 3000], ['b', 1000]]));
  near(r.figure, cocomoHours(4000), 1e-9);
  near(r.shares.get('a') + r.shares.get('b'), r.figure, 1e-9);
  near(r.shares.get('a') / r.shares.get('b'), 3, 1e-9);
  // B is above 1, so one run on the total is larger than the two separate runs
  assert.ok(r.figure > cocomoHours(3000) + cocomoHours(1000));
});

test('FR2.3: one eligible stage gets the whole figure; a stage without lines has no share; no lines, no figure', () => {
  const one = allocateCocomo(new Map([['a', 500], ['b', 0], ['c', undefined]]));
  near(one.shares.get('a'), cocomoHours(500), 1e-9);
  assert.equal(one.shares.get('b'), null);
  assert.equal(one.shares.get('c'), null);
  const none = allocateCocomo(new Map([['a', 0]]));
  assert.equal(none.figure, null);
  assert.equal(none.shares.get('a'), null);
  assert.equal(allocateCocomo(undefined).figure, null);
});

test('FR3.2 / FR2.4: a cocomo override changes the intent figure; same input gives the same output', () => {
  const s = parseCocomo({ a: 5.88 }, 'r.json').settings;
  const sizes = new Map([['a', 3000], ['b', 1000]]);
  near(allocateCocomo(sizes, s).figure / allocateCocomo(sizes).figure, 2, 1e-9);
  assert.deepEqual(allocateCocomo(sizes), allocateCocomo(sizes));
});

// ---- calibration settings and net lines ----
import { factorFor } from '../src/cocomo.mjs';
import { stageCodeLinesNet } from '../src/changes.mjs';

test('FR1.1/FR1.2/FR2.1: factor, factors and lines parse; factorFor takes the scope, then factor, then 1', () => {
  const s = parseCocomo({ factor: 0.5, factors: { poc: 2 }, lines: 'net' }, 'r.json').settings;
  assert.equal(s.lines, 'net');
  assert.equal(factorFor(s, 'poc'), 2);
  assert.equal(factorFor(s, 'express'), 0.5);
  assert.equal(factorFor(parseCocomo({}, 'r.json').settings, 'express'), 1);
  assert.equal(factorFor(undefined, 'express'), 1);
  assert.equal(parseCocomo({}, 'r.json').settings.lines, 'gross');
});

test('FR1.4: a factor that is not above zero and a bad line setting are refused with the file and field', () => {
  assert.equal(parseRates('{"cocomo":{"factor":0}}', 'r.json').error, 'Rates file r.json: cocomo.factor must be a number above zero.');
  assert.equal(parseRates('{"cocomo":{"factors":{"poc":-1}}}', 'r.json').error, 'Rates file r.json: cocomo.factors.poc must be a number above zero.');
  assert.equal(parseRates('{"cocomo":{"factors":[1]}}', 'r.json').error, 'Rates file r.json: cocomo.factors must be an object.');
  assert.equal(parseRates('{"cocomo":{"lines":"all"}}', 'r.json').error, 'Rates file r.json: cocomo.lines must be "gross" or "net".');
});

test('FR1.5: the cocomo block comes whole from the file in effect; a file with only cocomo keeps the built-in hours', () => {
  const t = tmpDir();
  try {
    writeFileSync(join(t.base, 'r.json'), '{"cocomo":{"factors":{"poc":0.5}}}');
    const r = loadRates({ projectDir: t.base, ratesFile: 'r.json' });
    assert.equal(r.builtInHours, true);
    assert.equal(r.rates, BUILT_IN_RATES);
    assert.deepEqual(r.cocomo.factors, { poc: 0.5 });
    assert.equal(r.cocomo.a, 2.94);
  } finally {
    t.cleanup();
  }
});

const NET_WIN = new Map([['build', [{ start: T('2026-01-01T10:00:00Z'), end: T('2026-01-01T10:30:00Z') }]], ['test', [{ start: T('2026-01-01T10:30:00Z'), end: T('2026-01-01T11:00:00Z') }]]]);
const wr = (iso, path, tool, added, removed = 0) => ({ timestamp: T(iso), path, tool, added, removed });

test('FR2.3: a file whole-written twice counts once (last write plus later additions); lines go to the stage of the last write', () => {
  const w = [
    wr('2026-01-01T10:01:00Z', '/proj/src/a.js', 'fs_write', 100),
    wr('2026-01-01T10:10:00Z', '/proj/src/a.js', 'fs_write', 80),
    wr('2026-01-01T10:12:00Z', '/proj/src/a.js', 'fs_append', 5),
    wr('2026-01-01T10:40:00Z', '/proj/src/a.js', 'fs_append', 5),
  ];
  const net = stageCodeLinesNet(w, NET_WIN, ROOT);
  assert.equal(net.get('build'), 0);
  assert.equal(net.get('test'), 90);
});

test('FR2.3: an edit counts added minus removed and a file never counts below 0', () => {
  const w = [
    wr('2026-01-01T10:01:00Z', '/proj/src/a.js', 'fs_write', 10),
    wr('2026-01-01T10:02:00Z', '/proj/src/a.js', 'str_replace', 4, 1),
    wr('2026-01-01T10:03:00Z', '/proj/src/b.js', 'fs_write', 3),
    wr('2026-01-01T10:04:00Z', '/proj/src/b.js', 'str_replace', 0, 50),
  ];
  const net = stageCodeLinesNet(w, NET_WIN, ROOT);
  assert.equal(net.get('build'), 13);
});

test('FR2.4: the excluded folders, files outside the project and writes outside the windows do not count in net', () => {
  const w = [
    wr('2026-01-01T10:01:00Z', '/proj/aidlc/x.md', 'fs_write', 50),
    wr('2026-01-01T10:01:00Z', '/proj/.kiro/x.md', 'fs_write', 50),
    wr('2026-01-01T10:01:00Z', '/elsewhere/x.js', 'fs_write', 50),
    wr('2026-01-01T12:00:00Z', '/proj/src/late.js', 'fs_write', 50),
    wr('2026-01-01T10:02:00Z', '/proj/src/ok.js', 'fs_write', 7),
  ];
  assert.equal(stageCodeLinesNet(w, NET_WIN, ROOT).get('build'), 7);
});

test('FR2.2: stageSizes with gross counts every added line, with net counts each file once', () => {
  const audits = [{ intent: 'i', text: ['**Timestamp**: 2026-01-01T10:00:00Z\n**Event**: STAGE_STARTED\n**Stage**: build\n', '**Timestamp**: 2026-01-01T11:00:00Z\n**Event**: STAGE_COMPLETED\n**Stage**: build\n'].join('\n---\n') }];
  const w = [wr('2026-01-01T10:01:00Z', '/proj/src/a.js', 'fs_write', 100), wr('2026-01-01T10:02:00Z', '/proj/src/a.js', 'fs_write', 100)];
  assert.equal(stageSizes(audits, w, ROOT).get('i').get('build'), 200);
  assert.equal(stageSizes(audits, w, ROOT, 'gross').get('i').get('build'), 200);
  assert.equal(stageSizes(audits, w, ROOT, 'net').get('i').get('build'), 100);
});

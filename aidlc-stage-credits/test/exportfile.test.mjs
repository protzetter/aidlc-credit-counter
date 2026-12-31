import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildExport,
  serializeExport,
  parseExport,
  csvField,
  CSV_COLUMNS,
  CSV_COLUMNS_V1,
  CSV_COLUMNS_V2,
  CSV_COLUMNS_V3,
  CSV_COLUMNS_V4,
  CSV_COLUMNS_V5,
} from '../src/exportfile.mjs';
import { PRICES_AS_OF } from '../src/prices.mjs';
import { addRecord, newFigures } from '../src/claude.mjs';
import { BUILT_IN_PRICES } from '../src/prices.mjs';
import { applyAdjustments, parseAdjustments } from '../src/adjust.mjs';

const totals = {
  stages: [
    { stage: 'intent-capture', credits: 15.674123456789 },
    { stage: 'plan, "quoted"\nstage', credits: 0.1 },
  ],
  outside: 1.3780000000001,
  total: 0,
};
const make = () =>
  buildExport({
    toolVersion: '1.0.0',
    person: 'ana, the "first"',
    intent: '261122-example',
    exportedAt: '2026-11-22T10:00:00.000Z',
    totals,
  });

const good = () => ({
  format_version: 1,
  tool_version: '1.0.0',
  person: 'ana',
  intent: 'i1',
  exported_at: '2026-11-22T10:00:00Z',
  stages: [{ stage: 'a', credits: 1 }],
  outside: 0,
});
const bad = (patch) => JSON.stringify({ ...good(), ...patch });

test('FR3.2/BR3.5: JSON and CSV round trip give the same data at full precision', () => {
  const exp = make();
  assert.deepEqual(parseExport(serializeExport(exp, 'json')).export, exp);
  assert.deepEqual(parseExport(serializeExport(exp, 'csv')).export, exp);
});

test('BR3.4: an export holds only the allowed fields', () => {
  const exp = buildExport({
    toolVersion: '1.0.0',
    person: 'ana',
    intent: 'i',
    exportedAt: '2026-01-01T00:00:00Z',
    totals: { stages: [{ stage: 's', credits: 1, secret: 'x' }], outside: 0, total: 1, path: '/home/x' },
  });
  assert.deepEqual(Object.keys(exp), [
    'format_version',
    'tool_version',
    'person',
    'intent',
    'scope',
    'complexity',
    'exported_at',
    'credit_cost',
    'prices_as_of',
    'stages',
    'outside',
    'outside_claude',
  ]);
  assert.deepEqual(Object.keys(exp.stages[0]), ['stage', 'credits', 'elapsed_hours', 'multiplier', 'cocomo_hours', 'claude']);
  const csv = serializeExport(exp, 'csv').split('\n');
  assert.equal(csv[0], CSV_COLUMNS.join(','));
  assert.equal(csv[1], `6,1.0.0,ana,i,default,,2026-01-01T00:00:00Z,stage,s,1,0,1,,0.02,${PRICES_AS_OF},,,,,`);
  assert.equal(csv[2], `6,1.0.0,ana,i,default,,2026-01-01T00:00:00Z,outside,,0,,,,0.02,${PRICES_AS_OF},,,,,`);
});

test('FR5.1/NFR5: an export holds the cocomo hours and no line counts, paths or file names', () => {
  const exp = buildExport({
    toolVersion: '1.7.0',
    person: 'ana',
    intent: 'i',
    exportedAt: '2026-01-01T00:00:00Z',
    totals: { stages: [{ stage: 's', credits: 1, lines: 437, path: '/home/x/secret.js' }], outside: 0, files: ['a.js'] },
    cocomo: new Map([['s', 12.5]]),
  });
  assert.equal(exp.stages[0].cocomo_hours, 12.5);
  for (const f of ['json', 'csv']) {
    const text = serializeExport(exp, f);
    assert.doesNotMatch(text, /437|secret|a\.js|lines|path/, f);
  }
});

test('BR3.5: CSV quotes commas, quotes and line breaks', () => {
  assert.equal(csvField('plain'), 'plain');
  assert.equal(csvField('a,b'), '"a,b"');
  assert.equal(csvField('say "hi"'), '"say ""hi"""');
  assert.equal(csvField('two\nlines'), '"two\nlines"');
});

test('BR4.2: each unusable-file reason is rejected', () => {
  const cases = [
    ['empty file', '', /empty/],
    ['bad JSON', '{"format_version":', /not valid JSON/],
    ['missing field', JSON.stringify({ ...good(), person: undefined }), /"person" is missing/],
    ['newer format_version', bad({ format_version: 7 }), /newer than this tool reads \(6\)/],
    ['unknown complexity level', bad({ format_version: 3, scope: 'poc', complexity: 'huge' }), /complexity is not empty/],
    ['missing complexity in v3', bad({ format_version: 3, scope: 'poc' }), /"complexity" is missing/],
    ['bad exported_at', bad({ exported_at: 'yesterday' }), /exported_at/],
    ['empty person', bad({ person: '   ' }), /person is empty/],
    ['empty intent', bad({ intent: '' }), /intent is empty/],
    ['negative credits', bad({ stages: [{ stage: 'a', credits: -1 }] }), /negative/],
    ['credits not a number', bad({ stages: [{ stage: 'a', credits: '3' }] }), /not a number/],
    ['outside not a number', bad({ outside: 'x' }), /outside credits is not a number/],
    ['negative outside', bad({ outside: -0.5 }), /outside credits is negative/],
    [
      'duplicate stage',
      bad({ stages: [{ stage: 'a', credits: 1 }, { stage: 'a', credits: 2 }] }),
      /appears twice/,
    ],
    ['reserved stage name', bad({ stages: [{ stage: 'outside a stage', credits: 1 }] }), /named like the outside row/],
    ['no stage row', bad({ stages: [] }), /no stage row/],
    ['CSV with an open quote', 'format_version\n"abc', /CSV/],
    ['CSV with the wrong header', 'a,b,c\n1,2,3', /header/],
  ];
  for (const [name, text, reason] of cases) {
    const r = parseExport(text);
    assert.ok(r.reason, `${name} should be rejected`);
    assert.match(r.reason, reason, name);
  }
});

test('FR4.1/FR4.2: v3 carries the level in JSON and CSV; an empty level is accepted', () => {
  for (const complexity of ['', 'small', 'medium', 'large']) {
    const exp = buildExport({
      toolVersion: '1.4.0',
      person: 'ana',
      intent: 'i',
      scope: 'poc',
      complexity,
      exportedAt: '2026-01-01T00:00:00.000Z',
      totals: { stages: [{ stage: 'a', credits: 1.5 }], outside: 0.25 },
    });
    assert.equal(exp.complexity, complexity);
    assert.deepEqual(parseExport(serializeExport(exp, 'json')).export, exp);
    assert.deepEqual(parseExport(serializeExport(exp, 'csv')).export, exp);
  }
});

test('FR4.3: v2 JSON and v2 CSV (header without complexity) still parse, with no complexity field', () => {
  const v2 = {
    format_version: 2,
    tool_version: '1.3.0',
    person: 'ana',
    intent: 'i',
    scope: 'poc',
    exported_at: '2026-01-01T00:00:00Z',
    stages: [{ stage: 'a', credits: 1, elapsed_hours: 2 }],
    outside: 0,
  };
  const read = { ...v2, stages: [{ stage: 'a', credits: 1, elapsed_hours: 2, multiplier: 1 }] };
  assert.deepEqual(parseExport(JSON.stringify(v2)).export, read);
  const csv = [
    CSV_COLUMNS_V2.join(','),
    '2,1.3.0,ana,i,poc,2026-01-01T00:00:00Z,stage,a,1,2',
    '2,1.3.0,ana,i,poc,2026-01-01T00:00:00Z,outside,,0,',
  ].join('\n');
  assert.deepEqual(parseExport(csv).export, read);
});

test('BR4.2: a usable export is accepted and the person is trimmed', () => {
  const r = parseExport(bad({ person: '  ana  ' }));
  assert.equal(r.export.person, 'ana');
});

test('BR4.2: a CSV with a bad credit figure or no outside row is rejected', () => {
  const head = CSV_COLUMNS_V1.join(',');
  const base = '1,1.0.0,ana,i,2026-01-01T00:00:00Z';
  assert.match(parseExport(`${head}\n${base},stage,a,abc\n${base},outside,,0\n`).reason, /not a number/);
  assert.match(parseExport(`${head}\n${base},outside,,0\n`).reason, /no stage row/);
  assert.match(parseExport(`${head}\n${base},stage,a,1\n`).reason, /"outside" is missing/);
});
test('FR6.1: v4 JSON and CSV round trip with the per-stage multiplier', () => {
  const exp = buildExport({
    toolVersion: '1.5.0',
    person: 'ana',
    intent: 'i',
    scope: 'poc',
    complexity: 'small',
    exportedAt: '2026-01-01T00:00:00.000Z',
    totals: { stages: [{ stage: 'a', credits: 1.5 }, { stage: 'b', credits: 2 }], outside: 0.25 },
    elapsed: new Map([['a', 2]]),
    multipliers: new Map([['a', 1.5]]),
  });
  assert.equal(exp.format_version, 6);
  assert.deepEqual(exp.stages.map((s) => s.multiplier), [1.5, 1]);
  for (const f of ['json', 'csv']) {
    assert.deepEqual(parseExport(serializeExport(exp, f)).export, exp, f);
  }
});

test('FR5.1 to FR5.3: v5 JSON and CSV round trip with cocomo_hours (a number or null)', () => {
  const exp = buildExport({
    toolVersion: '1.7.0',
    person: 'ana',
    intent: 'i',
    scope: 'poc',
    complexity: 'small',
    exportedAt: '2026-01-01T00:00:00.000Z',
    totals: { stages: [{ stage: 'a', credits: 1.5 }, { stage: 'b', credits: 2 }], outside: 0.25 },
    cocomo: new Map([['a', 123.456789012345]]),
  });
  assert.equal(exp.format_version, 6);
  assert.deepEqual(exp.stages.map((s) => s.cocomo_hours), [123.456789012345, null]);
  for (const f of ['json', 'csv']) assert.deepEqual(parseExport(serializeExport(exp, f)).export, exp, f);
});

test('FR5.3: v4 JSON and CSV still read, with no cocomo_hours', () => {
  const v4 = {
    format_version: 4,
    tool_version: '1.6.0',
    person: 'ana',
    intent: 'i',
    scope: 'poc',
    complexity: '',
    exported_at: '2026-01-01T00:00:00Z',
    stages: [{ stage: 'a', credits: 1, elapsed_hours: 2, multiplier: 1.5 }],
    outside: 0,
  };
  assert.deepEqual(parseExport(JSON.stringify(v4)).export, v4);
  const csv = [
    CSV_COLUMNS_V4.join(','),
    '4,1.6.0,ana,i,poc,,2026-01-01T00:00:00Z,stage,a,1,2,1.5',
    '4,1.6.0,ana,i,poc,,2026-01-01T00:00:00Z,outside,,0,,',
  ].join('\n');
  assert.deepEqual(parseExport(csv).export, v4);
});

test('FR5.3: a negative or text cocomo_hours, and a missing one in v5, are refused', () => {
  const v5 = (c) => ({
    format_version: 5,
    tool_version: '1.7.0',
    person: 'ana',
    intent: 'i',
    scope: 'poc',
    complexity: '',
    exported_at: '2026-01-01T00:00:00Z',
    stages: [{ stage: 'a', credits: 1, elapsed_hours: 2, multiplier: 1, cocomo_hours: c }],
    outside: 0,
  });
  assert.equal(parseExport(JSON.stringify(v5(null))).reason, undefined);
  assert.equal(parseExport(JSON.stringify(v5(0))).reason, undefined);
  assert.match(parseExport(JSON.stringify(v5(-1))).reason, /cocomo_hours of stage "a" is negative/);
  assert.match(parseExport(JSON.stringify(v5('3'))).reason, /cocomo_hours of stage "a" is not a number/);
  assert.match(parseExport(JSON.stringify(v5(undefined))).reason, /cocomo_hours/);
  const csv = [CSV_COLUMNS_V5.join(','), '5,1.7.0,ana,i,poc,,2026-01-01T00:00:00Z,stage,a,1,2,1,abc', '5,1.7.0,ana,i,poc,,2026-01-01T00:00:00Z,outside,,0,,,'].join('\n');
  assert.match(parseExport(csv).reason, /cocomo_hours "abc" is not a number/);
});

test('NFR3: a v3 file reads with multiplier 1 for every stage', () => {
  const v3 = {
    format_version: 3,
    tool_version: '1.4.0',
    person: 'ana',
    intent: 'i',
    scope: 'poc',
    complexity: 'large',
    exported_at: '2026-01-01T00:00:00Z',
    stages: [{ stage: 'a', credits: 1, elapsed_hours: 2 }],
    outside: 0,
  };
  assert.deepEqual(parseExport(JSON.stringify(v3)).export.stages, [{ stage: 'a', credits: 1, elapsed_hours: 2, multiplier: 1 }]);
  const csv = [
    CSV_COLUMNS_V3.join(','),
    '3,1.4.0,ana,i,poc,large,2026-01-01T00:00:00Z,stage,a,1,2',
    '3,1.4.0,ana,i,poc,large,2026-01-01T00:00:00Z,outside,,0,',
  ].join('\n');
  assert.deepEqual(parseExport(csv).export.stages, [{ stage: 'a', credits: 1, elapsed_hours: 2, multiplier: 1 }]);
});

test('FR6.4: version 7 and a multiplier outside 0.25 to 4.0 are refused', () => {
  const v4 = (patch, mult) => ({
    format_version: 4,
    tool_version: '1.5.0',
    person: 'ana',
    intent: 'i',
    scope: 'poc',
    complexity: '',
    exported_at: '2026-01-01T00:00:00Z',
    stages: [{ stage: 'a', credits: 1, elapsed_hours: 2, multiplier: mult }],
    outside: 0,
    ...patch,
  });
  assert.match(parseExport(JSON.stringify(v4({ format_version: 7 }, 1))).reason, /newer than this tool reads \(6\)/);
  assert.match(parseExport(JSON.stringify(v4({}, 9))).reason, /multiplier of stage "a" is outside/);
  assert.match(parseExport(JSON.stringify(v4({}, 0.1))).reason, /outside/);
  assert.match(parseExport(JSON.stringify(v4({}, '2'))).reason, /not a number/);
  assert.equal(parseExport(JSON.stringify(v4({}, 4))).reason, undefined);
});

test('NFR1: an export built from an adjustments file whose basis holds paths contains none of them', () => {
  const parsed = parseAdjustments(
    JSON.stringify({
      format_version: 1,
      intents: { i: { a: { multiplier: 2, basis: ['construction/secret-plan.md', 'deadbeefcafe0123'] } } },
    }),
    'adj.json',
  );
  const rows = applyAdjustments(
    { rows: [{ intent: 'i', stage: 'a', manual: 1, actual: 1, saved: 0 }], total: { manual: 1, actual: 1, saved: 0 } },
    parsed.adjustments,
  ).rows;
  const exp = buildExport({
    toolVersion: '1.5.0',
    person: 'ana',
    intent: 'i',
    exportedAt: '2026-01-01T00:00:00.000Z',
    totals: { stages: [{ stage: 'a', credits: 1 }], outside: 0 },
    multipliers: new Map(rows.map((r) => [r.stage, r.multiplier])),
  });
  for (const f of ['json', 'csv']) {
    const text = serializeExport(exp, f);
    assert.doesNotMatch(text, /secret-plan|deadbeef|basis/, f);
    assert.match(text, /2/);
  }
  assert.equal(exp.stages[0].multiplier, 2);
});

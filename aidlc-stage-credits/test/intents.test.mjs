import test from 'node:test';
import assert from 'node:assert/strict';
import { attributeIntents, costLine, formatIntentsReport, formatStageUsage, reportModel } from '../src/intents.mjs';
import { computeHours } from '../src/intents.mjs';
import { attribute } from '../src/lib.mjs';
import { BUILT_IN_PRICES } from '../src/prices.mjs';
import { BUILT_IN_RATES } from '../src/rates.mjs';

const ev = (ts, event, stage) => `**Timestamp**: ${ts}\n**Event**: ${event}\n**Stage**: ${stage}\n`;
const T = (s) => Date.parse(`2026-01-01T${s}Z`);
const rec = (s, credits) => ({ timestamp: T(s), credits });
const tok = (input, output, w5 = 0, w1 = 0, read = 0) => ({ input, output, cacheWrite5m: w5, cacheWrite1h: w1, cacheRead: read });
const crec = (s, model, tokens) => ({ time: T(s), model, tokens });
const claudeOf = (records) => ({ records, prices: BUILT_IN_PRICES });

const A = {
  intent: 'i-a',
  text: [ev('2026-01-01T10:00:00Z', 'STAGE_STARTED', 'alpha'), ev('2026-01-01T10:10:00Z', 'STAGE_COMPLETED', 'alpha')].join('\n---\n'),
};
const B = {
  intent: 'i-b',
  text: [ev('2026-01-01T10:30:00Z', 'STAGE_STARTED', 'beta'), ev('2026-01-01T10:40:00Z', 'STAGE_COMPLETED', 'beta')].join('\n---\n'),
};

test('FR1.4/FR3.2: both tools count in the same window, each under its own figures', () => {
  const t = attributeIntents([A, B], [rec('10:05:00', 1.5)], claudeOf([crec('10:02:00', 'claude-sonnet-4-5-x', tok(1000, 100)), crec('10:06:00', 'claude-sonnet-4-5-x', tok(10, 10))]));
  const alpha = t.rows.find((r) => r.stage === 'alpha');
  assert.equal(alpha.credits, 1.5);
  assert.equal(alpha.claude.records, 2);
  assert.equal(alpha.claude.totalTokens, 1120);
  // 1010 input x 3 + 110 output x 15 = 4680 micro-dollars
  assert.equal(alpha.claude.pico, 4680000000n);
  assert.deepEqual(t.tools, { kiro: true, claude: true });
});

test('FR3.2: a record in no window goes to outside any stage; the stages and outside add up to the total', () => {
  const t = attributeIntents([A, B], [], claudeOf([crec('10:02:00', 'claude-sonnet-4-5-x', tok(100, 0)), crec('10:20:00', 'claude-sonnet-4-5-x', tok(200, 0)), crec('10:35:00', 'claude-opus-4-5-x', tok(300, 0))]));
  assert.equal(t.claude.outside.totalTokens, 200);
  const staged = t.rows.reduce((n, r) => n + (r.claude ? r.claude.totalTokens : 0), 0);
  assert.equal(staged + t.claude.outside.totalTokens, t.claude.total.totalTokens);
  assert.equal(t.claude.total.pico, t.rows.reduce((p, r) => p + (r.claude ? r.claude.pico : 0n), 0n) + t.claude.outside.pico);
});

test('FR3.5: a stage with no Claude Code record shows n/a, not 0, and the Kiro credits stay a number', () => {
  const totals = attributeIntents([A, B], [rec('10:05:00', 1)], claudeOf([crec('10:35:00', 'claude-sonnet-4-5-x', tok(100, 0))]));
  const text = formatIntentsReport(totals, computeHours([A, B], new Map(), BUILT_IN_RATES));
  const alpha = text.split('\n').find((l) => /\balpha\b/.test(l));
  assert.match(alpha, /1\.000 +n\/a +n\/a +0\.02 /);
  const beta = text.split('\n').find((l) => /\bbeta\b/.test(l));
  assert.match(beta, /0\.000 +100 +0\.00 +0\.00 /);
});

test('FR3.1/FR3.4: a tool with no data has no column and is not named; the total dollars column always shows', () => {
  const kiroOnly = formatIntentsReport(attributeIntents([A], [rec('10:05:00', 1)]), computeHours([A], new Map(), BUILT_IN_RATES));
  assert.match(kiroOnly, /Kiro credits +total dollars \(est\.\)/);
  assert.doesNotMatch(kiroOnly, /Claude/);
  const claudeOnly = formatIntentsReport(
    attributeIntents([A], [], claudeOf([crec('10:05:00', 'claude-sonnet-4-5-x', tok(1000, 1000))]), { kiro: false, claude: true }),
    computeHours([A], new Map(), BUILT_IN_RATES),
  );
  assert.match(claudeOnly, /Claude Code tokens +Claude Code dollars \(est\.\) +total dollars \(est\.\)/);
  assert.doesNotMatch(claudeOnly, /Kiro/);
  assert.match(claudeOnly, /^ +TOTAL +2,000 +0\.02 +0\.02 /m);
});

test('FR2.3/FR3.5: unpriced and incomplete records label the figure partial with their counts; no price at all says so', () => {
  const records = [
    crec('10:01:00', 'claude-sonnet-4-5-x', tok(1000, 0)),
    crec('10:02:00', 'claude-nobody-1', tok(5, 5)),
    crec('10:03:00', 'claude-sonnet-4-5-x', { ...tok(10, 0), cacheRead: null }),
  ];
  const t = attributeIntents([A], [], claudeOf(records), { kiro: false, claude: true });
  const text = formatIntentsReport(t, computeHours([A], new Map(), BUILT_IN_RATES));
  assert.match(text, /0\.00 partial \(1 record without a price, 1 incomplete\)/);
  assert.match(text, /total dollars \(est\.\)/);
  assert.match(text, /0\.00 partial *\n?/);
  const onlyUnpriced = formatIntentsReport(attributeIntents([A], [], claudeOf([crec('10:01:00', 'claude-nobody-1', tok(5, 5))]), { kiro: false, claude: true }), computeHours([A], new Map(), BUILT_IN_RATES));
  assert.match(onlyUnpriced, /no price \(1 record\)/);
});

test('FR3.3/NFR1: the grand total is Kiro credits times the credit cost plus the Claude Code dollars, exact to the cent', () => {
  const totals = attributeIntents([A], [rec('10:05:00', 100)], claudeOf([crec('10:01:00', 'claude-opus-4-5-x', tok(1_000_000, 100_000))]));
  // 100 credits x 0.02 = 2.00; opus 1M x 5 + 100k x 25 = 5 + 2.5 = 7.50; total 9.50
  assert.match(costLine(totals, 0.02), /^Estimated cost: 9\.50 dollars \(an estimate; Kiro 100\.000 credits at 0\.02 each = 2\.00 plus Claude Code 7\.50\)\.$/);
  const model = reportModel(totals, computeHours([A], new Map(), BUILT_IN_RATES), { creditCost: 0.02 });
  assert.equal(model.data.totalRow.cells[model.data.usageCount - 1], '9.50');
  assert.equal(model.data.totalPico, 9500000000000n);
  // a different credit cost changes only the Kiro part
  assert.match(costLine(totals, 0.05), /^Estimated cost: 12\.50 dollars/);
});

test('FR2.4: the report says its dollar figures are estimates rounded to the cent', () => {
  const text = formatIntentsReport(attributeIntents([A], [rec('10:05:00', 1)]), computeHours([A], new Map(), BUILT_IN_RATES));
  assert.match(text, /Dollar figures are estimates, rounded to the cent when shown/);
});

test('FR3.2: the single-intent attribution adds the same Claude Code figures and prints a stage table for export', () => {
  const windows = [{ stage: 'alpha', start: T('10:00:00'), end: T('10:10:00') }];
  const t = attribute(windows, [rec('10:05:00', 2)], claudeOf([crec('10:02:00', 'claude-haiku-4-5-x', tok(1_000_000, 0)), crec('10:30:00', 'claude-haiku-4-5-x', tok(1_000_000, 0))]));
  assert.equal(t.stages[0].claude.pico, 1000000000000n);
  assert.equal(t.claude.outside.pico, 1000000000000n);
  assert.equal(t.claude.total.records, 2);
  const text = formatStageUsage({ ...t, tools: { kiro: true, claude: true } }, { creditCost: 0.02 });
  assert.match(text, /^alpha +2\.000 +1,000,000 +1\.00 +1\.04$/m);
  assert.match(text, /^TOTAL +2\.000 +2,000,000 +2\.00 +2\.04$/m);
});

test('FR2.1: a record between two intents is counted once, on "outside any stage"', () => {
  const t = attributeIntents([A, B], [rec('10:05:00', 1), rec('10:20:00', 0.5), rec('10:35:00', 2)]);
  assert.deepEqual(t.rows, [
    { intent: 'i-a', stage: 'alpha', credits: 1 },
    { intent: 'i-b', stage: 'beta', credits: 2 },
  ]);
  assert.equal(t.outside, 0.5);
  assert.equal(t.total, 3.5);
});

test('FR2.2: overlapping windows of two intents give the record to the latest-starting one', () => {
  const C = {
    intent: 'i-c',
    text: [ev('2026-01-01T10:05:00Z', 'STAGE_STARTED', 'gamma'), ev('2026-01-01T10:15:00Z', 'STAGE_COMPLETED', 'gamma')].join('\n---\n'),
  };
  const t = attributeIntents([A, C], [rec('10:07:00', 4), rec('10:02:00', 1)]);
  assert.equal(t.rows.find((r) => r.stage === 'gamma').credits, 4);
  assert.equal(t.rows.find((r) => r.stage === 'alpha').credits, 1);
  assert.equal(t.outside, 0);
});

test('FR2.3: a window still open ends at that audit last time; the end itself is excluded', () => {
  const open = { intent: 'i-o', text: [ev('2026-01-01T10:00:00Z', 'STAGE_STARTED', 'alpha'), ev('2026-01-01T10:30:00Z', 'STAGE_STARTED', 'beta')].join('\n---\n') };
  const t = attributeIntents([open], [rec('10:10:00', 1), rec('10:30:00', 2), rec('11:00:00', 8)]);
  assert.equal(t.rows.find((r) => r.stage === 'alpha').credits, 1);
  assert.equal(t.rows.find((r) => r.stage === 'beta').credits, 0);
  assert.equal(t.outside, 10);
});

test('NFR1: the total equals the sum of all rows plus outside; rows print at 3 decimals', () => {
  const records = [rec('10:01:00', 0.1), rec('10:02:00', 0.2), rec('10:31:00', 1.23456), rec('12:00:00', 0.0004)];
  const t = attributeIntents([A, B], records);
  const sum = t.rows.reduce((a, r) => a + r.credits, 0) + t.outside;
  assert.ok(Math.abs(sum - t.total) < 1e-9);
  const text = formatIntentsReport(t);
  assert.match(text, /i-a\s+alpha\s+0\.300/);
  assert.match(text, /i-b\s+beta\s+1\.235/);
  assert.match(text, /^ +subtotal +0\.300$/m);
  assert.match(text, /outside any stage\s+0\.000/);
  assert.match(text, /TOTAL\s+1\.535/);
  assert.equal(text.split('\n').filter((l) => l.includes('outside any stage')).length, 1);
});

test('FR2.4: exact layout for a small fixture (name once per group, subtotals, rules)', () => {
  const text = formatIntentsReport({
    rows: [
      { intent: 'i-a', stage: 'alpha', credits: 1 },
      { intent: 'i-a', stage: 'beta', credits: 0.5 },
      { intent: 'i-bb', stage: 'gamma', credits: 2 },
    ],
    outside: 0.25,
    total: 3.75,
  });
  const c = (a, b, v) => `${a.padEnd(6)}  ${b.padEnd(17)}  ${v.padStart(10)}`;
  const rule = c('-'.repeat(6), '-'.repeat(17), '-'.repeat(10));
  assert.equal(
    text,
    [
      c('intent', 'stage', 'credits'),
      rule,
      c('i-a', 'alpha', '1.000'),
      c('', 'beta', '0.500'),
      c('', 'subtotal', '1.500'),
      rule,
      c('i-bb', 'gamma', '2.000'),
      c('', 'subtotal', '2.000'),
      rule,
      c('', 'outside any stage', '0.250'),
      rule,
      c('', 'TOTAL', '3.750'),
    ].join('\n'),
  );
});

/** Splits a formatted report into its data lines (not header, not rules). */
function dataLines(text) {
  return text.split('\n').slice(1).filter((l) => !/^[- ]+$/.test(l) || l.trim() === '');
}
const parse = (l) => ({ intent: l.slice(0, 6).trim(), stage: l.slice(8, 25).trim(), credits: Number(l.slice(27)) });

test('FR2.4/NFR1: each subtotal is its group sum; subtotals plus outside equal TOTAL; name once per group', () => {
  const records = [rec('10:01:00', 0.1), rec('10:02:00', 0.2), rec('10:31:00', 1.23456), rec('10:05:00', 0.0004), rec('12:00:00', 0.5)];
  const t = attributeIntents([A, B], records);
  const lines = dataLines(formatIntentsReport(t)).map(parse);
  let group = [];
  let subtotals = 0;
  let outside = 0;
  let total = null;
  const names = [];
  for (const l of lines) {
    if (l.stage === 'subtotal') {
      const sum = group.reduce((s, g) => s + g.credits, 0);
      assert.ok(Math.abs(sum - l.credits) < 0.0015, `subtotal ${l.credits} vs rows ${sum}`);
      subtotals += l.credits;
      group = [];
    } else if (l.stage === 'outside any stage') outside = l.credits;
    else if (l.stage === 'TOTAL') total = l.credits;
    else {
      if (group.length === 0) names.push(l.intent);
      else assert.equal(l.intent, '', 'intent column is blank after the first row of a group');
      group.push(l);
    }
  }
  assert.deepEqual(names, ['i-a', 'i-b']);
  assert.ok(Math.abs(subtotals + outside - total) < 0.0025);
  assert.equal(total, 2.035);
});

test('FR2.4: a group whose stages sum to zero shows subtotal 0.000', () => {
  const text = formatIntentsReport(attributeIntents([A, B], [rec('10:35:00', 2)]));
  const lines = text.split('\n');
  const alphaAt = lines.findIndex((l) => /^i-a\s+alpha\s+0\.000$/.test(l));
  assert.ok(alphaAt > 0);
  assert.match(lines[alphaAt + 1], /^ +subtotal +0\.000$/);
});

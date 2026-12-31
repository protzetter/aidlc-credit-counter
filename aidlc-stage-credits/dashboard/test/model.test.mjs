import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CONTROLS,
  SORT_OPTIONS,
  STAGE_MARK_LEGEND,
  applyControls,
  attentionCounts,
  byHandLine,
  claudeDollarsText,
  completeLabel,
  filterByState,
  filterIntents,
  fmtAbout,
  fmtCredits,
  fmtHours,
  fmtPico,
  fmtTokens,
  fmt3,
  parseRoute,
  partialLabel,
  progressLabel,
  resolveRoute,
  routeHash,
  savedFigure,
  sortIntents,
  stageMarks,
  stateLabel,
  levelChip,
  scopeChip,
  themeToggleLabel,
  timelineBars,
  totalDollarsText,
} from '../src/model.js';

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

// ---- status-first overview, number formatter, route, compact complete card, mark legend ----------

const cur = (done, total) => ({ ...prog(done, total), current: { stage: 's', state: 'current', label: 'in progress' } });
const mixed = [
  { intent: '261201-zulu', scope: 'mvp', level: 'high', credits: 5, saved: 10, manual: 12, progress: prog(7, 7) },
  { intent: '261202-yankee', scope: 'express', level: 'low', credits: 2, saved: -3, manual: 1, progress: prog(4, 4) },
  { intent: '261203-xray', scope: 'express', level: null, credits: 1, saved: 4, manual: 5, progress: cur(2, 5) },
  { intent: '261204-alpha', scope: 'mvp', level: 'low', credits: 3, saved: 1, manual: 2, progress: { available: false } },
  { intent: '261205-bravo', scope: 'mvp', level: 'low', credits: 3, saved: -1, manual: 2, progress: cur(1, 3) },
];
const slugs = (list) => list.map((i) => i.intent.slice(7));

test('F1: attention counts (complete, in progress, negative hours); an intent can be complete and negative', () => {
  assert.deepEqual(attentionCounts(mixed), { all: 5, complete: 2, progress: 2, negative: 2, noProgress: 1 });
  assert.deepEqual(attentionCounts([]), { all: 0, complete: 0, progress: 0, negative: 0, noProgress: 0 });
});

test('F2: the default order is needs attention first: in progress, then negative hours, then the rest by name', () => {
  assert.equal(DEFAULT_CONTROLS.sort, 'attention');
  assert.deepEqual(slugs(sortIntents(mixed, 'attention')), ['bravo', 'xray', 'yankee', 'alpha', 'zulu']);
  assert.deepEqual(slugs(applyControls(mixed, DEFAULT_CONTROLS)), ['bravo', 'xray', 'yankee', 'alpha', 'zulu']);
  assert.deepEqual(slugs(applyControls(mixed, { sort: 'saved-desc' })), ['zulu', 'xray', 'alpha', 'bravo', 'yankee']);
});

test('F2: the state filter keeps All, Complete, In progress and Negative, and combines with the search', () => {
  assert.equal(filterByState(mixed, 'all').length, 5);
  assert.deepEqual(slugs(filterByState(mixed, 'complete')), ['zulu', 'yankee']);
  assert.deepEqual(slugs(filterByState(mixed, 'progress')), ['xray', 'bravo']);
  assert.deepEqual(slugs(filterByState(mixed, 'negative')), ['yankee', 'bravo']);
  assert.deepEqual(slugs(applyControls(mixed, { query: 'mvp', state: 'progress' })), ['bravo']);
  assert.deepEqual(applyControls(mixed, { state: 'negative', query: 'zzz' }), []);
});

test('F5: one number formatter with a thousands separator; credits are whole above 1000', () => {
  assert.equal(fmtHours(1613.61), '1,613.6');
  assert.equal(fmt3(1760.401), '1,760.401');
  assert.equal(fmtCredits(1760.401), '1,760');
  assert.equal(fmtCredits(999.94), '999.9');
  assert.equal(fmtCredits(12.346), '12.35');
  assert.equal(fmtCredits(0), '0.00');
  assert.equal(fmtHours(null), 'n/a');
  assert.equal(fmtCredits(undefined), 'n/a');
  assert.equal(fmtAbout(122.8), '123');
  assert.equal(fmtAbout(4.26), '4.3');
});

test('F9/F20: card figures: "vs about N hours by hand", and a dash with "no estimate" when saved is missing', () => {
  assert.equal(byHandLine({ manual: 122.8 }), 'vs about 123 hours by hand');
  assert.equal(byHandLine({ manual: null }), null);
  assert.deepEqual(savedFigure({ saved: 1613.61 }), { text: '1,613.6 hours', note: '', estimated: true });
  assert.deepEqual(savedFigure({ saved: null }), { text: '\u2014', note: 'no estimate', estimated: false });
  assert.deepEqual(savedFigure({ saved: Number.NaN }), { text: '\u2014', note: 'no estimate', estimated: false });
});

test('F7: a complete intent has one compact label; others have none', () => {
  assert.equal(completeLabel(mixed[0]), 'Complete \u00b7 7 of 7 stages');
  assert.equal(completeLabel({ progress: prog(1, 1) }), 'Complete \u00b7 1 of 1 stage');
  assert.equal(completeLabel(mixed[2]), null);
  assert.equal(completeLabel(mixed[3]), null);
});

test('F15: the hash route reads and writes #intent=<slug>; an unknown slug falls back to the overview', () => {
  assert.equal(routeHash('261219-react-dashboard'), '#intent=261219-react-dashboard');
  assert.equal(routeHash('a b/c'), '#intent=a%20b%2Fc');
  assert.deepEqual(parseRoute('#intent=261219-react-dashboard'), { intent: '261219-react-dashboard' });
  assert.deepEqual(parseRoute(routeHash('a b/c')), { intent: 'a b/c' });
  for (const h of ['', '#', '#main', '#intent=', '#intent=%E0%A4%A', undefined]) assert.deepEqual(parseRoute(h), { intent: null }, String(h));
  assert.deepEqual(resolveRoute('#intent=261201-zulu', mixed), { view: 'detail', intent: '261201-zulu', notFound: null });
  assert.deepEqual(resolveRoute('#intent=nope', mixed), { view: 'overview', intent: null, notFound: 'nope' });
  assert.deepEqual(resolveRoute('', mixed), { view: 'overview', intent: null, notFound: null });
});

test('F19/F23: the stage marks have a legend, and a timeline row carries its hours', () => {
  assert.deepEqual(STAGE_MARK_LEGEND.map((m) => m.mark), ['no rate', 'limited']);
  assert.ok(STAGE_MARK_LEGEND.every((m) => m.text.length > 10));
  const t = timelineBars([
    { stage: 'a', start: '2026-01-01T10:00:00.000Z', end: '2026-01-01T10:30:00.000Z' },
    { stage: 'a', start: '2026-01-01T11:00:00.000Z', end: '2026-01-01T11:30:00.000Z' },
  ]);
  assert.equal(t.rows[0].hours, 1);
});

test('theme toggle names the action, never the current theme', () => {
  assert.equal(themeToggleLabel('dark'), 'Switch to light theme');
  assert.equal(themeToggleLabel('light'), 'Switch to dark theme');
});

test('F10: chip values are bare words; the label words are added by the chip markup', () => {
  assert.equal(scopeChip({ scope: 'express' }), 'express');
  assert.equal(levelChip({ level: 'medium' }), 'medium');
  assert.equal(levelChip({ level: null }), 'none');
});

// ---- Claude Code figures (BR3.5, BR3.9, BR5.1, BR5.2) ------------------------------------------

test('BR2.4: dollars are written from whole pico-dollars, rounded half up to the cent once', () => {
  assert.equal(fmtPico('5000000000'), '0.01'); // exactly half a cent rounds up
  assert.equal(fmtPico('4999999999'), '0.00');
  assert.equal(fmtPico('1234567890123456'), '1,234.57');
  assert.equal(fmtPico('0'), '0.00');
  assert.equal(fmtPico(null), 'n/a');
  assert.equal(fmtPico('abc'), 'n/a');
});

test('BR3.5: no Claude Code record is n/a, never 0; a real 0 stays 0', () => {
  assert.equal(fmtTokens(null), 'n/a');
  assert.equal(fmtTokens(undefined), 'n/a');
  assert.equal(fmtTokens(0), '0');
  assert.equal(fmtTokens(1234567), '1,234,567');
  assert.equal(claudeDollarsText({ claudePico: null, claudeRecords: 0, unpriced: 0, incomplete: 0 }), 'n/a');
  assert.equal(claudeDollarsText({ claudePico: '0', claudeRecords: 2, unpriced: 0, incomplete: 0 }), '0.00');
});

test('BR2.3/BR3.9: no price and partial are words with counts, not colour', () => {
  const x = { claudePico: '30000000000', claudeRecords: 3, unpriced: 2, incomplete: 1, partial: true, totalPico: '40000000000' };
  assert.equal(partialLabel(x), 'partial (2 records without a price, 1 incomplete)');
  assert.equal(claudeDollarsText(x), '0.03 partial (2 records without a price, 1 incomplete)');
  assert.equal(totalDollarsText(x), '0.04 partial');
  assert.equal(claudeDollarsText({ claudePico: '0', claudeRecords: 1, unpriced: 1, incomplete: 0 }), 'no price (1 record)');
  assert.equal(partialLabel({ unpriced: 1, incomplete: 0 }), 'partial (1 record without a price)');
  assert.equal(partialLabel({ unpriced: 0, incomplete: 0 }), '');
  assert.equal(totalDollarsText({ partial: false, totalPico: '1000000000000' }), '1.00');
});

test('FR5.1: sort by total dollars in both directions; the options are in the list', () => {
  const list = [
    { intent: '261201-a', totalDollars: 5, credits: 1 },
    { intent: '261202-b', totalDollars: 9, credits: 1 },
    { intent: '261203-c', totalDollars: 1, credits: 1 },
  ];
  assert.deepEqual(sortIntents(list, 'dollars', 'desc').map((i) => i.intent.slice(7)), ['b', 'a', 'c']);
  assert.deepEqual(sortIntents(list, 'dollars', 'asc').map((i) => i.intent.slice(7)), ['c', 'a', 'b']);
  assert.deepEqual(slugs(applyControls(list, { sort: 'dollars-desc' })), ['b', 'a', 'c']);
  assert.ok(SORT_OPTIONS.some((o) => o.id === 'dollars-desc' && /Total dollars \(est\.\)/.test(o.label)));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addRecord,
  cacheReadShare,
  dedupeRecords,
  freshTokens,
  insideProject,
  isEmptyRecord,
  isPartial,
  mergeFigures,
  modelList,
  newFigures,
  parseClaudeLine,
  parseClaudeWrites,
} from '../src/claude.mjs';
import { BUILT_IN_PRICES } from '../src/prices.mjs';

const line = (over = {}, usage, msg = {}) =>
  JSON.stringify({
    type: 'assistant',
    sessionId: 's1',
    cwd: '/work/p',
    isSidechain: false,
    timestamp: '2026-01-01T10:00:00Z',
    message: {
      id: 'm1',
      model: 'claude-sonnet-4-5-20250929',
      usage: usage ?? {
        input_tokens: 10,
        output_tokens: 20,
        cache_creation_input_tokens: 30,
        cache_creation: { ephemeral_5m_input_tokens: 10, ephemeral_1h_input_tokens: 20 },
        cache_read_input_tokens: 40,
      },
      ...msg,
    },
    ...over,
  });

test('FR1.3: an assistant record with usage gives time, model, ids and the token kinds', () => {
  const { record } = parseClaudeLine(line());
  assert.equal(record.time, Date.parse('2026-01-01T10:00:00Z'));
  assert.equal(record.model, 'claude-sonnet-4-5-20250929');
  assert.equal(record.sessionId, 's1');
  assert.equal(record.recordId, 'm1');
  assert.equal(record.cwd, '/work/p');
  assert.deepEqual(record.tokens, { input: 10, output: 20, cacheWrite5m: 10, cacheWrite1h: 20, cacheRead: 40 });
});

test('FR1.3: a single cache creation total is stored as 5 minutes; other record kinds carry no usage', () => {
  const { record } = parseClaudeLine(line({}, { input_tokens: 1, output_tokens: 2, cache_creation_input_tokens: 9, cache_read_input_tokens: 0 }));
  assert.equal(record.tokens.cacheWrite5m, 9);
  assert.equal(record.tokens.cacheWrite1h, 0);
  assert.deepEqual(parseClaudeLine(JSON.stringify({ type: 'user', message: { content: 'hi' } })), {});
  assert.deepEqual(parseClaudeLine(JSON.stringify({ type: 'cost-state', totalCostUSD: 1 })), {});
  assert.deepEqual(parseClaudeLine(''), {});
});

test('FR1.5: an invalid line is reported as bad, never thrown', () => {
  assert.deepEqual(parseClaudeLine('not json'), { bad: true });
  assert.deepEqual(parseClaudeLine('{"type":"assistant",'), { bad: true });
});

test('FR1.6: a missing or non-numeric count is unknown (null), the others stay', () => {
  const { record } = parseClaudeLine(line({}, { input_tokens: '5', output_tokens: 7, cache_creation_input_tokens: 0, cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: 0 } }));
  assert.equal(record.tokens.input, null);
  assert.equal(record.tokens.cacheRead, null);
  assert.equal(record.tokens.output, 7);
  const neg = parseClaudeLine(line({}, { input_tokens: -1, output_tokens: 1.5 })).record;
  assert.equal(neg.tokens.input, null);
  assert.equal(neg.tokens.output, null);
  assert.equal(neg.tokens.cacheWrite5m, null);
});

test('R-03: a record whose known counts are all 0 is empty (the synthetic lines)', () => {
  const zero = parseClaudeLine(line({}, { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 }, { model: '<synthetic>' })).record;
  assert.equal(isEmptyRecord(zero), true);
  assert.equal(isEmptyRecord(parseClaudeLine(line()).record), false);
  const unknown = parseClaudeLine(line({}, {})).record;
  assert.equal(isEmptyRecord(unknown), false);
});

test('R-01: a repeated message id counts once, the highest output wins, a tie goes to the later line', () => {
  const mk = (id, out, input, sessionId = 's1') => parseClaudeLine(line({ sessionId }, { input_tokens: input, output_tokens: out, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 }, { id })).record;
  const kept = dedupeRecords([mk('a', 1, 1), mk('a', 5, 2), mk('a', 3, 3), mk('b', 7, 4), mk('b', 7, 5), mk('a', 2, 9, 's2')]);
  assert.equal(kept.length, 3);
  assert.equal(kept[0].tokens.input, 2); // output 5 wins
  assert.equal(kept[1].tokens.input, 5); // tie: later line
  assert.equal(kept[2].sessionId, 's2'); // same message id in another session is another record
});

test('FR1.2: the working folder is the project root or inside it, as written', () => {
  assert.equal(insideProject('/work/p', '/work/p'), true);
  assert.equal(insideProject('/work/p/', '/work/p'), true);
  assert.equal(insideProject('/work/p/sub/dir', '/work/p/'), true);
  assert.equal(insideProject('/work/p2', '/work/p'), false);
  assert.equal(insideProject('/work/P', '/work/p'), false);
  assert.equal(insideProject(null, '/work/p'), false);
});

test('FR2.2/FR2.3/FR1.6: figures add tokens and exact dollars, count unpriced and incomplete records', () => {
  const fig = newFigures();
  const rec = (model, tokens) => ({ model, tokens });
  addRecord(fig, rec('claude-sonnet-4-5-x', { input: 100, output: 50, cacheWrite5m: 600, cacheWrite1h: 400, cacheRead: 2000 }), BUILT_IN_PRICES);
  assert.equal(fig.pico, 6300000000n);
  assert.equal(isPartial(fig), false);
  addRecord(fig, rec('claude-nobody', { input: 1, output: 1, cacheWrite5m: 0, cacheWrite1h: 0, cacheRead: 0 }), BUILT_IN_PRICES);
  addRecord(fig, rec(null, { input: 1, output: 1, cacheWrite5m: 0, cacheWrite1h: 0, cacheRead: 0 }), BUILT_IN_PRICES);
  addRecord(fig, rec('claude-sonnet-4-5-x', { input: 10, output: null, cacheWrite5m: 0, cacheWrite1h: 0, cacheRead: 0 }), BUILT_IN_PRICES);
  assert.equal(fig.records, 4);
  assert.equal(fig.unpriced, 2);
  assert.equal(fig.incomplete, 1);
  assert.equal(fig.pico, 6300000000n + 30000000n);
  assert.equal(fig.totalTokens, 3150 + 2 + 2 + 10);
  assert.equal(isPartial(fig), true);
  assert.equal(fig.models.get('(no model)').unpriced, 1);
  const sum = mergeFigures(newFigures(), fig);
  assert.equal(sum.pico, fig.pico);
  assert.equal(sum.models.get('claude-sonnet-4-5-x').records, 2);
});

const write = (id, name, input, ts = '2026-01-01T10:00:00Z') =>
  JSON.stringify({ type: 'assistant', timestamp: ts, message: { id: `m-${id}`, content: [{ type: 'tool_use', id, name, input }] } });
const failure = (id) => JSON.stringify({ type: 'user', timestamp: '2026-01-01T10:00:01Z', message: { content: [{ type: 'tool_result', tool_use_id: id, is_error: true, content: 'denied' }] } });

test('FR6.1: Write, Edit and MultiEdit calls count their lines; a failed result takes the call out', () => {
  const text = [
    write('t1', 'Write', { file_path: '/work/p/a.js', content: 'one\ntwo\nthree\n' }),
    write('t2', 'Edit', { file_path: '/work/p/a.js', old_string: 'one', new_string: 'x\ny' }, '2026-01-01T10:01:00Z'),
    write('t3', 'MultiEdit', { file_path: '/work/p/b.js', edits: [{ old_string: 'a', new_string: 'b\nc' }, { old_string: 'd\ne', new_string: 'f' }] }, '2026-01-01T10:02:00Z'),
    write('t4', 'Write', { file_path: '/work/p/c.js', content: 'lost\n' }),
    failure('t4'),
    write('t5', 'Read', { file_path: '/work/p/d.js' }),
    write('t6', 'Write', { content: 'no path' }),
    'not json',
  ].join('\n');
  const w = parseClaudeWrites(text);
  assert.deepEqual(w.map((x) => [x.path, x.tool, x.added, x.removed]), [
    ['/work/p/a.js', 'fs_write', 3, 0],
    ['/work/p/a.js', 'str_replace', 2, 1],
    ['/work/p/b.js', 'str_replace', 3, 3],
  ]);
});

test('FR6.2: a session without write calls has no writes', () => {
  assert.deepEqual(parseClaudeWrites(line()), []);
});

test('cache read share: the percent of tokens read from the prompt cache, one decimal; null with no tokens', () => {
  const fig = newFigures();
  assert.equal(cacheReadShare(fig), null);
  assert.equal(cacheReadShare(null), null);
  fig.tokens.cacheRead = 968;
  fig.tokens.output = 22;
  fig.tokens.cacheWrite5m = 10;
  fig.totalTokens = 1000;
  assert.equal(cacheReadShare(fig), 96.8);
  fig.tokens.cacheRead = 1;
  fig.totalTokens = 3;
  assert.equal(cacheReadShare(fig), 33.3);
});

test('tokens shown leave out the cache reads, the models carry them beside', () => {
  const fig = newFigures();
  const rec = (model, input, output, cacheWrite5m, cacheRead) => ({ model, tokens: { input, output, cacheWrite5m, cacheWrite1h: 0, cacheRead } });
  addRecord(fig, rec('claude-opus-4-5-20251101', 10, 20, 30, 900), BUILT_IN_PRICES);
  addRecord(fig, rec('claude-opus-4-5-20251101', 1, 2, 3, 100), BUILT_IN_PRICES);
  assert.equal(fig.totalTokens, 1066);
  assert.equal(freshTokens(fig), 66);
  assert.equal(cacheReadShare(fig), 93.8);
  assert.deepEqual(modelList(fig).map((m) => [m.model, m.tokens, m.cacheRead]), [['claude-opus-4-5-20251101', 66, 1000]]);
  const other = newFigures();
  addRecord(other, rec('claude-opus-4-5-20251101', 0, 0, 0, 50), BUILT_IN_PRICES);
  mergeFigures(fig, other);
  assert.equal(freshTokens(fig), 66);
  assert.equal(modelList(fig)[0].cacheRead, 1050);
});

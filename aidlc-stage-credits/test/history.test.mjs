import test from 'node:test';
import assert from 'node:assert/strict';
import { HISTORY_FILE_NAME, historyPath, mergeHistory, parseHistory, recordKey, serializeHistory } from '../src/history.mjs';

const rec = (sessionId, recordId, time, output, extra = {}) => ({
  time,
  sessionId,
  recordId,
  model: 'claude-sonnet-4-5-20250929',
  cwd: '/p',
  sidechain: false,
  tokens: { input: 1, output, cacheWrite5m: 0, cacheWrite1h: 0, cacheRead: 5, ...extra },
});

test('the history file sits in the aidlc folder of the project', () => {
  assert.equal(historyPath('/work/p'), `/work/p/aidlc/${HISTORY_FILE_NAME}`);
});

test('a record is named by a short hash of its session id and message id, never by them', () => {
  const a = recordKey(rec('sess-1', 'msg-1', 1, 2));
  assert.match(a, /^[0-9a-f]{20}$/);
  assert.equal(a, recordKey(rec('sess-1', 'msg-1', 999, 77)), 'time and counts do not change the name of a message');
  assert.notEqual(a, recordKey(rec('sess-1', 'msg-2', 1, 2)));
  assert.notEqual(a, recordKey(rec('sess-2', 'msg-1', 1, 2)));
  // a record without a message id is named by its own figures
  const n1 = recordKey(rec('sess-1', null, 1, 2));
  assert.notEqual(n1, recordKey(rec('sess-1', null, 1, 3)));
  assert.equal(n1, recordKey(rec('sess-1', null, 1, 2)));
});

test('serialize and parse round trip; rows are sorted by time and written one per line', () => {
  const rows = mergeHistory([rec('s', 'b', 20, 2), rec('s', 'a', 10, 1, { cacheRead: null })], []).rows;
  const text = serializeHistory(rows);
  assert.equal(text.split('\n').filter((l) => l.startsWith('    [')).length, 2);
  const back = parseHistory(text);
  assert.equal(back.error, undefined);
  assert.deepEqual(back.rows.map((r) => r[1]), [10, 20]);
  assert.equal(back.rows[0][7], null, 'an unknown count stays unknown');
  assert.doesNotMatch(text, /"s"|sess-|msg/);
});

test('a history file that is not usable is refused with its reason', () => {
  assert.match(parseHistory('{').error, /not valid JSON/);
  assert.match(parseHistory('[]').error, /not an object/);
  assert.match(parseHistory('{"format_version":2,"records":[]}').error, /format_version 2/);
  assert.match(parseHistory('{"format_version":1,"records":{}}').error, /records is not a list/);
  assert.match(parseHistory('{"format_version":1,"records":[["k",1,"m",1,2,3]]}').error, /a record row is not/);
  assert.match(parseHistory('{"format_version":1,"records":[["k",1,"m",1,2,3,4,-5]]}').error, /a record row is not/);
  const row = '["k",1,"m",1,2,3,4,5]';
  assert.match(parseHistory(`{"format_version":1,"records":[${row},${row}]}`).error, /appears twice/);
});

test('merge: the history adds what the session files no longer have; a message counts once with its highest output', () => {
  const old = mergeHistory([rec('s', 'a', 10, 5), rec('s', 'b', 20, 7)], []).rows;
  const m = mergeHistory([rec('s', 'b', 20, 9), rec('s', 'c', 30, 1)], old);
  assert.equal(m.records.length, 3);
  assert.equal(m.recovered, 1, 'a is only in the history');
  assert.equal(m.added, 1, 'c is new');
  assert.equal(m.records.find((r) => r.tokens.output === 9) !== undefined, true, 'b was written again with a higher output');
  // a lower output read later never replaces a higher one kept
  const low = mergeHistory([rec('s', 'b', 20, 3)], m.rows);
  assert.equal(low.records.find((r) => r.time === 20).tokens.output, 9);
  assert.equal(low.added, 0);
});

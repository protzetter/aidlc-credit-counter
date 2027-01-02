// The Claude Code usage history of a project: a small file in the project's aidlc/ folder that keeps
// the usage records the tool has read, so the figures survive when Claude Code deletes its own old
// session files. It holds only counts, times and model names: no text, no paths, no session ids (a
// record is named by a short hash). Reading and writing the file is here; everything else is pure.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TOKEN_KINDS } from './claude.mjs';

/** The file, inside the project's aidlc/ folder. */
export const HISTORY_FILE_NAME = 'stage-credits-claude-history.json';
export const HISTORY_FORMAT_VERSION = 1;

/** The path of the history file of a project. */
export const historyPath = (projectRoot) => join(projectRoot, 'aidlc', HISTORY_FILE_NAME);

const hash = (parts) => createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 20);

/** The short name of a record: by session id and message id, or by its own figures when it has no message id. */
export function recordKey(rec) {
  if (rec.recordId !== null && rec.recordId !== undefined && rec.recordId !== '') return hash([rec.sessionId ?? '', rec.recordId]);
  return hash(['no-id', rec.sessionId ?? '', rec.time, rec.model ?? null, ...TOKEN_KINDS.map((k) => rec.tokens[k])]);
}

const outputOf = (rec) => rec.tokens.output ?? -1;

/** A history row: `[key, time, model, input, output, cacheWrite5m, cacheWrite1h, cacheRead]`; an unknown count is null. */
const rowOf = (rec) => [recordKey(rec), rec.time, rec.model ?? null, ...TOKEN_KINDS.map((k) => rec.tokens[k] ?? null)];

/** The record a history row stands for (as `readClaudeUsage` makes them, without text or folders). */
function recordOf(row) {
  const [key, time, model, ...counts] = row;
  return { time, sessionId: '', recordId: key, model, cwd: null, sidechain: false, tokens: Object.fromEntries(TOKEN_KINDS.map((k, i) => [k, counts[i]])), fromHistory: true };
}

const isCount = (v) => v === null || (Number.isInteger(v) && v >= 0);

/**
 * Check the text of a history file.
 * @returns {{rows:Array}|{error:string}}
 */
export function parseHistory(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    return { error: 'it is not valid JSON' };
  }
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) return { error: 'it is not an object' };
  if (obj.format_version !== HISTORY_FORMAT_VERSION) return { error: `format_version ${obj.format_version} is not ${HISTORY_FORMAT_VERSION}` };
  if (!Array.isArray(obj.records)) return { error: 'records is not a list' };
  const seen = new Set();
  for (const r of obj.records) {
    const ok =
      Array.isArray(r) &&
      r.length === 3 + TOKEN_KINDS.length &&
      typeof r[0] === 'string' &&
      r[0] !== '' &&
      Number.isFinite(r[1]) &&
      (r[2] === null || typeof r[2] === 'string') &&
      r.slice(3).every(isCount);
    if (!ok) return { error: 'a record row is not [key, time, model, input, output, cache write 5m, cache write 1h, cache read]' };
    if (seen.has(r[0])) return { error: `the record ${r[0]} appears twice` };
    seen.add(r[0]);
  }
  return { rows: obj.records };
}

/** The text of a history file: sorted by time then key, one row per line, so a commit shows only added rows. */
export function serializeHistory(rows) {
  const sorted = [...rows].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const head = {
    note: 'Claude Code usage kept by aidlc-stage-credits so the figures survive when Claude Code deletes old session files. Counts, times and model names only.',
    columns: ['key', 'time_ms', 'model', 'input', 'output', 'cache_write_5m', 'cache_write_1h', 'cache_read'],
  };
  return (
    `{\n  "format_version": ${HISTORY_FORMAT_VERSION},\n  "note": ${JSON.stringify(head.note)},\n  "columns": ${JSON.stringify(head.columns)},\n  "records": [\n` +
    sorted.map((r) => `    ${JSON.stringify(r)}`).join(',\n') +
    `\n  ]\n}\n`
  );
}

/**
 * Put the records read now together with the history. Per record name the row with the highest output
 * count wins, a tie goes to the record read now, so a message Claude Code wrote several times counts once.
 * @param {object[]} live records read from the session files now
 * @param {Array} rows rows of the history file
 * @returns {{records:object[], rows:Array, recovered:number, added:number}} `records` is what the figures use, `rows` what
 *   the file holds afterwards, `recovered` the records only the history has, `added` the rows the file did not have yet.
 */
export function mergeHistory(live, rows) {
  const best = new Map(rows.map((r) => [r[0], { rec: recordOf(r), row: r, fresh: false }]));
  const known = new Set(best.keys());
  for (const rec of live) {
    const key = recordKey(rec);
    const cur = best.get(key);
    if (cur === undefined || outputOf(rec) >= outputOf(cur.rec)) best.set(key, { rec, row: rowOf(rec), fresh: true });
  }
  const liveKeys = new Set(live.map(recordKey));
  const entries = [...best.entries()];
  return {
    records: entries.map(([, e]) => e.rec),
    rows: entries.map(([, e]) => e.row),
    recovered: entries.filter(([k]) => !liveKeys.has(k)).length,
    added: entries.filter(([k]) => !known.has(k)).length,
  };
}

/** Read the history file of a project: `{rows:[]}` when there is none, `{error}` naming the file when it cannot be used. */
export function loadHistory(file) {
  if (!existsSync(file)) return { rows: [], exists: false };
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch (e) {
    return { error: `Claude Code history file ${file} cannot be read (${e.code ?? e.message}).` };
  }
  const p = parseHistory(text);
  if (p.error) return { error: `Claude Code history file ${file} is not used: ${p.error}. Fix or remove it; it was not changed.` };
  return { rows: p.rows, exists: true, text };
}

/** Write the history file through a temporary file and a rename, so a failure leaves the old file whole. */
export function saveHistory(file, rows) {
  const tmp = `${file}.tmp-${process.pid}`;
  try {
    writeFileSync(tmp, serializeHistory(rows));
    renameSync(tmp, file);
    return null;
  } catch (e) {
    try {
      rmSync(tmp, { force: true });
    } catch {
      // nothing left to clean up
    }
    return `Claude Code history file ${file} could not be written (${e.code ?? e.message}).`;
  }
}

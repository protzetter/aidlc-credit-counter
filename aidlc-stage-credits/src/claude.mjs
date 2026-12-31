// Claude Code session records: parse one line, remove repeats, add up usage per stage, read file
// writes. Pure: no file access (the files are read in project.mjs).
import { costPico, priceFor } from './prices.mjs';
import { writeSize } from './changes.mjs';

/** The token kinds of a record, in the order they are shown. */
export const TOKEN_KINDS = Object.freeze(['input', 'output', 'cacheWrite5m', 'cacheWrite1h', 'cacheRead']);

/** Claude Code tools that write a file and carry the written text (BR6.1). */
export const CLAUDE_WRITE_TOOLS = Object.freeze(['Write', 'Edit', 'MultiEdit']);

const count = (v) => (Number.isInteger(v) && v >= 0 ? v : null);
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Token counts of a usage block; a count that is missing or not a whole number is null (unknown). */
function tokensOf(usage) {
  const t = {
    input: count(usage.input_tokens),
    output: count(usage.output_tokens),
    cacheWrite5m: null,
    cacheWrite1h: null,
    cacheRead: count(usage.cache_read_input_tokens),
  };
  const cc = usage.cache_creation;
  if (isObject(cc)) {
    t.cacheWrite5m = count(cc.ephemeral_5m_input_tokens);
    t.cacheWrite1h = count(cc.ephemeral_1h_input_tokens);
  }
  if (t.cacheWrite5m === null && t.cacheWrite1h === null) {
    // Only the single total is given: it is stored as 5 minutes (BR1.3).
    const total = count(usage.cache_creation_input_tokens);
    if (total !== null) {
      t.cacheWrite5m = total;
      t.cacheWrite1h = 0;
    }
  }
  return t;
}

/** True when a token count is unknown for any kind. */
export const hasUnknown = (tokens) => TOKEN_KINDS.some((k) => tokens[k] === null);

/** An assistant record whose known token counts are all 0 (such as `<synthetic>` lines) is not usage (R-03). */
export function isEmptyRecord(rec) {
  const known = TOKEN_KINDS.map((k) => rec.tokens[k]).filter((n) => n !== null);
  return known.length > 0 && known.every((n) => n === 0);
}

/**
 * One parsed JSON object of a session file: the usage record it carries, the write calls and the
 * results that mark a call as failed. Records of other kinds carry none of these.
 */
function readObject(obj) {
  const out = { record: null, calls: [], failed: [] };
  if (!isObject(obj)) return out;
  const time = Date.parse(obj.timestamp);
  const msg = isObject(obj.message) ? obj.message : null;
  if (obj.type === 'assistant' && msg) {
    if (isObject(msg.usage) && !Number.isNaN(time)) {
      out.record = {
        time,
        sessionId: typeof obj.sessionId === 'string' ? obj.sessionId : '',
        recordId: typeof msg.id === 'string' && msg.id !== '' ? msg.id : null,
        model: typeof msg.model === 'string' && msg.model !== '' ? msg.model : null,
        cwd: typeof obj.cwd === 'string' ? obj.cwd : null,
        sidechain: obj.isSidechain === true,
        tokens: tokensOf(msg.usage),
      };
    }
    if (Array.isArray(msg.content) && !Number.isNaN(time)) {
      for (const b of msg.content) {
        if (!isObject(b) || b.type !== 'tool_use' || !CLAUDE_WRITE_TOOLS.includes(b.name) || typeof b.id !== 'string') continue;
        const inp = isObject(b.input) ? b.input : {};
        const path = typeof inp.file_path === 'string' ? inp.file_path.trim() : '';
        if (path === '') continue;
        let size;
        if (b.name === 'Write') {
          if (typeof inp.content !== 'string') continue;
          size = writeSize('fs_write', { text: inp.content });
        } else if (b.name === 'Edit') {
          if (typeof inp.new_string !== 'string') continue;
          size = writeSize('str_replace', { newStr: inp.new_string, oldStr: inp.old_string });
        } else {
          if (!Array.isArray(inp.edits)) continue;
          size = { added: 0, removed: 0 };
          for (const e of inp.edits) {
            if (!isObject(e) || typeof e.new_string !== 'string') continue;
            const s = writeSize('str_replace', { newStr: e.new_string, oldStr: e.old_string });
            size.added += s.added;
            size.removed += s.removed;
          }
        }
        out.calls.push({ id: b.id, write: { timestamp: time, path, tool: b.name === 'Write' ? 'fs_write' : 'str_replace', ...size } });
      }
    }
  } else if (obj.type === 'user' && msg && Array.isArray(msg.content)) {
    for (const b of msg.content) {
      if (isObject(b) && b.type === 'tool_result' && b.is_error === true && typeof b.tool_use_id === 'string') out.failed.push(b.tool_use_id);
    }
  }
  return out;
}

/**
 * Read one line of a session file: `{record}` for an assistant record with usage (counts of an
 * unknown kind are null), `{bad:true}` for a line that is not valid JSON, `{}` for any other line.
 */
export function parseClaudeLine(line) {
  const text = String(line).trim();
  if (text === '') return {};
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    return { bad: true };
  }
  const r = readObject(obj);
  return r.record ? { record: r.record } : {};
}

/** A scan of session text: the usage records, the write calls and the lines that were bad. */
export function createScan() {
  return { records: [], calls: new Map(), failed: new Set(), badLines: 0 };
}

/** Add one line to a scan (one parse of the line serves usage and writes). */
export function scanLine(scan, line) {
  const text = String(line).trim();
  if (text === '') return;
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    scan.badLines++;
    return;
  }
  const r = readObject(obj);
  if (r.record) scan.records.push(r.record);
  for (const c of r.calls) if (!scan.calls.has(c.id)) scan.calls.set(c.id, c.write);
  for (const id of r.failed) scan.failed.add(id);
}

/** The writes of a scan whose result was not marked as an error, oldest first (R-08). */
export function scanWrites(scan) {
  const out = [];
  for (const [id, w] of scan.calls) if (!scan.failed.has(id)) out.push(w);
  return out.sort((a, b) => a.timestamp - b.timestamp);
}

/**
 * File writes of Claude Code in a session text: Write, Edit and MultiEdit calls that carry the written
 * text, unless the matching result is marked as an error. Lines are counted from the new text (gross);
 * `removed` holds the lines of the replaced text for the net count.
 * @returns {{timestamp:number, path:string, tool:string, added:number, removed:number}[]}
 */
export function parseClaudeWrites(text) {
  const scan = createScan();
  for (const line of String(text).split('\n')) scanLine(scan, line);
  return scanWrites(scan);
}

/**
 * One record per (session id, message id): the line with the highest output token count wins, a tie
 * goes to the later line (R-01). Records without a message id are all kept.
 */
export function dedupeRecords(records) {
  const best = new Map();
  const out = [];
  for (const r of records) {
    if (r.recordId === null) {
      out.push(r);
      continue;
    }
    const key = JSON.stringify([r.sessionId, r.recordId]);
    const cur = best.get(key);
    if (cur === undefined) {
      best.set(key, out.length);
      out.push(r);
    } else if ((r.tokens.output ?? -1) >= (out[cur].tokens.output ?? -1)) out[cur] = r;
  }
  return out;
}

/** True when `cwd` is the project root or a folder inside it (as written, trailing slashes removed). */
export function insideProject(cwd, projectRoot) {
  if (typeof cwd !== 'string' || cwd === '') return false;
  const norm = (s) => String(s).replace(/[\\/]+$/, '');
  const c = norm(cwd);
  const r = norm(projectRoot);
  return c === r || c.startsWith(`${r}/`) || c.startsWith(`${r}\\`);
}

// ---- figures -------------------------------------------------------------------------------------

/** An empty set of Claude Code figures (one stage, one intent or the whole project). */
export function newFigures() {
  return {
    records: 0,
    tokens: Object.fromEntries(TOKEN_KINDS.map((k) => [k, 0])),
    totalTokens: 0,
    pico: 0n,
    unpriced: 0,
    incomplete: 0,
    models: new Map(),
  };
}

function modelEntry(fig, model) {
  if (!fig.models.has(model)) fig.models.set(model, { model, records: 0, tokens: 0, cacheRead: 0, pico: 0n, unpriced: 0, incomplete: 0 });
  return fig.models.get(model);
}

/**
 * Add one record to figures. A record with a price adds its exact dollars (known kinds only); a record
 * without one adds its tokens and one to `unpriced`; a record with an unknown kind adds one to
 * `incomplete` (BR1.6, BR2.2, BR2.3).
 * @param {object} prices table from `mergePrices`
 */
export function addRecord(fig, rec, prices) {
  const m = modelEntry(fig, rec.model ?? '(no model)');
  let total = 0;
  for (const k of TOKEN_KINDS) {
    const n = rec.tokens[k] ?? 0;
    fig.tokens[k] += n;
    total += n;
  }
  fig.records++;
  fig.totalTokens += total;
  m.records++;
  m.tokens += total;
  m.cacheRead += rec.tokens.cacheRead ?? 0;
  if (hasUnknown(rec.tokens)) {
    fig.incomplete++;
    m.incomplete++;
  }
  const price = priceFor(prices, rec.model);
  if (price === null) {
    fig.unpriced++;
    m.unpriced++;
  } else {
    const c = costPico(rec.tokens, price);
    fig.pico += c;
    m.pico += c;
  }
  return fig;
}

/** Add the figures `b` into `a` (and return `a`). */
export function mergeFigures(a, b) {
  if (!b) return a;
  a.records += b.records;
  for (const k of TOKEN_KINDS) a.tokens[k] += b.tokens[k];
  a.totalTokens += b.totalTokens;
  a.pico += b.pico;
  a.unpriced += b.unpriced;
  a.incomplete += b.incomplete;
  for (const m of b.models.values()) {
    const e = modelEntry(a, m.model);
    e.records += m.records;
    e.tokens += m.tokens;
    e.cacheRead += m.cacheRead;
    e.pico += m.pico;
    e.unpriced += m.unpriced;
    e.incomplete += m.incomplete;
  }
  return a;
}

/** True when the dollar figure leaves records out (unpriced) or rests on incomplete ones (R-04, BR3.9). */
export const isPartial = (fig) => Boolean(fig) && (fig.unpriced > 0 || fig.incomplete > 0);

/**
 * The share of a figure's tokens that were read from the prompt cache, as a percent with one decimal
 * (a long Claude Code session re-reads its cached context on every turn, so this is usually most of the
 * total). Null when there are no tokens.
 */
export function cacheReadShare(fig) {
  if (!fig || !(fig.totalTokens > 0)) return null;
  return Math.round((fig.tokens.cacheRead / fig.totalTokens) * 1000) / 10;
}

/**
 * The tokens a figure shows: everything except the cache reads. A long Claude Code session re-reads its
 * cached context on every turn, which is most of all tokens and costs little, so the headline leaves it
 * out and the cache reads are shown beside it (`fig.tokens.cacheRead`).
 */
export const freshTokens = (fig) => fig.totalTokens - fig.tokens.cacheRead;

/** A figure's models as plain data, sorted by name: pico-dollars are strings; tokens leave out the cache reads. */
export function modelList(fig) {
  return [...fig.models.values()]
    .sort((x, y) => (x.model < y.model ? -1 : x.model > y.model ? 1 : 0))
    .map((m) => ({ model: m.model, records: m.records, tokens: m.tokens - m.cacheRead, cacheRead: m.cacheRead, pico: String(m.pico), unpriced: m.unpriced, incomplete: m.incomplete }));
}

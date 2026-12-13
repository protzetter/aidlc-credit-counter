// Pure logic for finding what a stage changed in the project, for the `artifacts` action.
// No file, process or network access: the session texts and the git log text come in.
import { isAbsolute, relative, resolve, sep } from 'node:path';

/** Kiro tools that write a file; their `args.path` is the file written. */
export const WRITE_TOOLS = ['fs_write', 'str_replace', 'fs_append'];

/** Top folders of the project that are never reported as changed files (AI-DLC record and install). */
export const SKIPPED_TOP_FOLDERS = ['aidlc', '.kiro', '.git'];

const INTERRUPTED = /interrupted/i;

const lineCount = (s) => (typeof s === 'string' && s !== '' ? s.replace(/\n$/, '').split('\n').length : 0);

/**
 * Lines a write call adds and removes, from its own arguments: `fs_write` adds every line of `text`
 * (a whole-file write; what it replaced is not known, so it removes 0), `fs_append` adds the lines of
 * `text`, `str_replace` adds the lines of `newStr` and removes the lines of `oldStr`.
 * @returns {{added:number, removed:number}}
 */
export function writeSize(toolName, args) {
  const a = args || {};
  if (toolName === 'str_replace') return { added: lineCount(a.newStr), removed: lineCount(a.oldStr) };
  return { added: lineCount(a.text), removed: 0 };
}

/**
 * File writes in a Kiro session text (`messages.jsonl` or a `sub-executions/*.jsonl` file).
 * A `tool_call` of a write tool counts unless its `tool_result` is a real failure: `success: false`
 * whose content does not say the call was interrupted. An interrupted call may have taken effect
 * (Kiro marks every call of an interrupted run as failed), so it counts.
 * @returns {{timestamp:number, path:string, added:number, removed:number}[]} `path` as the tool received it
 */
export function parseFileWrites(jsonlText) {
  const calls = new Map();
  const failed = new Set();
  for (const line of jsonlText.split('\n')) {
    if (!line.includes('"tool_call"') && !line.includes('"tool_result"')) continue;
    let obj;
    try {
      obj = JSON.parse(line);
    } catch {
      continue;
    }
    const p = obj && obj.payload;
    if (!p || typeof p.toolCallId !== 'string') continue;
    if (p.type === 'tool_call' && WRITE_TOOLS.includes(p.toolName)) {
      const path = p.args && typeof p.args.path === 'string' ? p.args.path.trim() : '';
      const t = Date.parse(obj.timestamp);
      if (path !== '' && !Number.isNaN(t) && !calls.has(p.toolCallId)) {
        calls.set(p.toolCallId, { timestamp: t, path, tool: p.toolName, ...writeSize(p.toolName, p.args) });
      }
    } else if (p.type === 'tool_result' && p.success === false) {
      const text = typeof p.content === 'string' ? p.content : JSON.stringify(p.content ?? '');
      if (!INTERRUPTED.test(text)) failed.add(p.toolCallId);
    }
  }
  const out = [];
  for (const [id, w] of calls) if (!failed.has(id)) out.push(w);
  return out.sort((a, b) => a.timestamp - b.timestamp);
}

/**
 * A written path relative to the project root with `/` separators, or null when it is outside the
 * project or under a skipped top folder (the AI-DLC record and install, `.git`).
 */
export function projectRelative(projectRoot, path) {
  const abs = isAbsolute(path) ? path : resolve(projectRoot, path);
  const rel = relative(projectRoot, abs);
  if (rel === '' || rel.startsWith('..') || isAbsolute(rel)) return null;
  const parts = rel.split(sep);
  if (SKIPPED_TOP_FOLDERS.includes(parts[0])) return null;
  return parts.join('/');
}

/**
 * Project files written during any of the windows (start <= t < end), with the number of writes and
 * the lines those writes added and removed (see `writeSize`).
 * @param {{timestamp:number,path:string,added?:number,removed?:number}[]} writes
 * @param {{start:number,end:number}[]} windows
 * @returns {{path:string, writes:number, added:number, removed:number}[]} sorted by path
 */
export function changedFilesInWindows(writes, windows, projectRoot) {
  const byPath = new Map();
  for (const w of writes) {
    if (!windows.some((win) => w.timestamp >= win.start && w.timestamp < win.end)) continue;
    const rel = projectRelative(projectRoot, w.path);
    if (rel === null) continue;
    const c = byPath.get(rel) ?? { path: rel, writes: 0, added: 0, removed: 0 };
    c.writes += 1;
    c.added += w.added ?? 0;
    c.removed += w.removed ?? 0;
    byPath.set(rel, c);
  }
  return [...byPath.values()].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

/**
 * Lines added in the project files written during the windows of one stage (the size COCOMO uses).
 * Files under the skipped top folders are not counted; tests and documentation are.
 * @returns {number}
 */
export function stageCodeLines(writes, windows, projectRoot) {
  return changedFilesInWindows(writes, windows, projectRoot).reduce((n, c) => n + c.added, 0);
}

/**
 * Net lines per stage for one intent (the `net` line setting, FR2.3). Each project file counts once:
 * a whole write (`fs_write`) replaces what the file counted before, an append adds its lines, an edit
 * adds its added lines minus its removed lines, and a file never counts below 0. A file's lines belong
 * to the stage of its last write. Only writes inside a stage window count; the excluded folders and the
 * project boundary are the same as for `stageCodeLines`.
 * @param {{timestamp:number,path:string,tool?:string,added?:number,removed?:number}[]} writes
 * @param {Map<string,{start:number,end:number}[]>} windowsByStage
 * @returns {Map<string,number>} every stage of `windowsByStage`, 0 when it has no lines
 */
export function stageCodeLinesNet(writes, windowsByStage, projectRoot) {
  const out = new Map([...windowsByStage.keys()].map((s) => [s, 0]));
  const files = new Map();
  const sorted = [...writes].sort((a, b) => a.timestamp - b.timestamp);
  for (const w of sorted) {
    let hit = null;
    for (const [stage, windows] of windowsByStage) {
      for (const win of windows) {
        if (w.timestamp >= win.start && w.timestamp < win.end && (!hit || win.start >= hit.start)) hit = { stage, start: win.start };
      }
    }
    if (hit === null) continue;
    const rel = projectRelative(projectRoot, w.path);
    if (rel === null) continue;
    const f = files.get(rel) ?? { lines: 0, stage: hit.stage };
    const added = w.added ?? 0;
    const removed = w.removed ?? 0;
    if (w.tool === 'fs_write') f.lines = added;
    else f.lines = Math.max(0, f.lines + added - removed);
    f.stage = hit.stage;
    files.set(rel, f);
  }
  for (const f of files.values()) out.set(f.stage, out.get(f.stage) + f.lines);
  return out;
}

/** Marker that starts each commit in the `git log` text this module reads. */
export const GIT_LOG_MARK = '@@commit ';

/**
 * Commits from `git log --format=@@commit %H %ct --name-only --relative`, oldest first.
 * @returns {{hash:string, time:number, files:string[]}[]} `time` in ms
 */
export function parseGitLog(text) {
  const commits = [];
  let cur = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line.startsWith(GIT_LOG_MARK)) {
      const [hash, ct] = line.slice(GIT_LOG_MARK.length).split(' ');
      const time = Number(ct) * 1000;
      cur = hash && Number.isFinite(time) ? { hash, time, files: [] } : null;
      if (cur) commits.push(cur);
    } else if (line !== '' && cur) cur.files.push(line);
  }
  return commits.sort((a, b) => a.time - b.time);
}

/** Hashes of the commits with start <= time < end, oldest first. */
export function commitsBetween(history, start, end) {
  return history.filter((c) => c.time >= start && c.time < end).map((c) => c.hash);
}

/**
 * Where to read the change of each file a stage wrote: the first commit at or after `since` that
 * touches the file, else none (still uncommitted, or changed back). Commits already listed for the
 * stage (`inWindow`) count too.
 * @param {{hash:string,time:number,files:string[]}[]} history oldest first
 * @param {string[]} files project-relative paths
 * @returns {{later:{hash:string, files:string[]}[], uncommitted:string[]}} `later` leaves out the
 *   commits in `inWindow`, whose diffs are already listed
 */
export function locateChanges(history, files, since, inWindow = []) {
  const byHash = new Map();
  const uncommitted = [];
  for (const f of files) {
    const c = history.find((h) => h.time >= since && h.files.includes(f));
    if (!c) uncommitted.push(f);
    else if (!inWindow.includes(c.hash)) {
      if (!byHash.has(c.hash)) byHash.set(c.hash, []);
      byHash.get(c.hash).push(f);
    }
  }
  const order = history.map((h) => h.hash);
  const later = [...byHash]
    .sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
    .map(([hash, fs]) => ({ hash, files: fs }));
  return { later, uncommitted };
}

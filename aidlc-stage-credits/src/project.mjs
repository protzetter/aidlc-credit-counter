// Data access: find the AI-DLC project, its active space and intent, the audit text and the Kiro sessions.
// Reads the project's files. Every function takes its folders as input (no use of the real home folder
// here). The one writer is `writeAdjustments`, used by the `adjust` command only.
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { StringDecoder } from 'node:string_decoder';
import { execFileSync } from 'node:child_process';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { PROJECT_ADJUST_FILE, parseAdjustments } from './adjust.mjs';
import { GIT_LOG_MARK, parseFileWrites, parseGitLog } from './changes.mjs';
import { parseCreditRecords, selectSessions } from './lib.mjs';
import { createScan, dedupeRecords, insideProject, isEmptyRecord, scanLine, scanWrites } from './claude.mjs';
import { DEFAULT_SCOPE } from './rates.mjs';

/** Name of the space used when `aidlc/active-space` is missing or blank. */
export const DEFAULT_SPACE = 'default';

function isDir(p) {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Nearest folder, starting at `startDir` and going up, that contains an `aidlc` folder (BR1.3).
 * @returns {string|null} the project root, or null when there is none
 */
export function findProjectRoot(startDir) {
  let dir = resolve(startDir);
  for (;;) {
    if (isDir(join(dir, 'aidlc'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function readTrimmed(file) {
  try {
    return readFileSync(file, 'utf8').trim();
  } catch {
    return '';
  }
}

/** The active space from `aidlc/active-space`; "default" when missing or blank (BR1.1). */
export function readActiveSpace(projectRoot) {
  return readTrimmed(join(projectRoot, 'aidlc', 'active-space')) || DEFAULT_SPACE;
}

/** Folder holding the intents of a space. */
export function intentsDir(projectRoot, space) {
  return join(projectRoot, 'aidlc', 'spaces', space, 'intents');
}

/**
 * The active intent of a space (BR1.2).
 * @returns {{intent:string, file:string}} `intent` is '' when the file is missing or blank
 */
export function readActiveIntent(projectRoot, space) {
  const file = join(intentsDir(projectRoot, space), 'active-intent');
  return { intent: readTrimmed(file), file };
}

/**
 * Audit markdown of an intent, all its `.md` files joined (sorted by name).
 * @returns {{dir:string, text:string, files:string[]}}
 */
export function readAudit(projectRoot, space, intent) {
  const dir = join(intentsDir(projectRoot, space), intent, 'audit');
  let files = [];
  if (isDir(dir)) {
    try {
      files = readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
    } catch {
      files = [];
    }
  }
  const parts = [];
  for (const f of files) {
    try {
      parts.push(readFileSync(join(dir, f), 'utf8'));
    } catch {
      // unreadable audit file; skip
    }
  }
  return { dir, text: parts.join('\n---\n'), files };
}

/**
 * The intents of a space, in order: the `dirName` of each entry of `intents.json`; when that file is
 * missing or unreadable, the intent folders (names starting with a dot are skipped), sorted by name.
 * @returns {string[]}
 */
export function listIntents(projectRoot, space) {
  const dir = intentsDir(projectRoot, space);
  try {
    const list = JSON.parse(readFileSync(join(dir, 'intents.json'), 'utf8'));
    if (Array.isArray(list)) {
      const names = [];
      for (const e of list) {
        const n = e && typeof e.dirName === 'string' ? e.dirName.trim() : '';
        if (n !== '' && !names.includes(n)) names.push(n);
      }
      return names;
    }
  } catch {
    // missing or unreadable: fall back to the folders
  }
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    return [];
  }
}

/**
 * Scope of each intent from `intents.json` (`scope` field); a missing or blank scope is `default`.
 * @returns {Map<string,string>} intent name to scope
 */
export function readIntentScopes(projectRoot, space) {
  const scopes = new Map();
  try {
    const list = JSON.parse(readFileSync(join(intentsDir(projectRoot, space), 'intents.json'), 'utf8'));
    if (Array.isArray(list)) {
      for (const e of list) {
        const n = e && typeof e.dirName === 'string' ? e.dirName.trim() : '';
        if (n === '' || scopes.has(n)) continue;
        const s = typeof e.scope === 'string' ? e.scope.trim() : '';
        scopes.set(n, s === '' ? DEFAULT_SCOPE : s);
      }
    }
  } catch {
    // missing or unreadable: every intent reads as default
  }
  return scopes;
}

/**
 * Number of requirement IDs in the intent's `inception/requirements-analysis/traceability.json`
 * (the length of its `ids` list). A missing or unreadable file, bad JSON or no ids gives null:
 * the intent has no complexity.
 * @returns {number|null}
 */
export function readRequirementIdCount(projectRoot, space, intent) {
  try {
    const file = join(intentsDir(projectRoot, space), intent, 'inception', 'requirements-analysis', 'traceability.json');
    const obj = JSON.parse(readFileSync(file, 'utf8'));
    const ids = obj && Array.isArray(obj.ids) ? obj.ids.length : 0;
    return ids > 0 ? ids : null;
  } catch {
    return null;
  }
}

/**
 * Audit text of each named intent. An intent with no audit file goes to `missing`.
 * @returns {{audits:{intent:string,text:string}[], missing:string[]}}
 */
export function readIntentAudits(projectRoot, space, names) {
  const audits = [];
  const missing = [];
  for (const intent of names) {
    const a = readAudit(projectRoot, space, intent);
    if (a.files.length === 0) missing.push(intent);
    else audits.push({ intent, text: a.text });
  }
  return { audits, missing };
}

/**
 * Kiro sessions of this project: `<sessionsRoot>/<workspace>/<session>/session.json` whose
 * `workspacePaths` or `rootPaths` include the project root (BR1.4). Kiro keeps the path a chat
 * started in under `workspacePaths` and adds later paths, such as a renamed project folder, only to
 * `rootPaths`, so both are checked. Unreadable session files are skipped.
 * @returns {{dir:string, workspacePaths:string[]}[]}
 */
export function findSessions(sessionsRoot, projectRoot) {
  const found = [];
  let workspaces = [];
  try {
    workspaces = readdirSync(sessionsRoot, { withFileTypes: true });
  } catch {
    return [];
  }
  for (const ws of workspaces) {
    if (!ws.isDirectory()) continue;
    const wsDir = join(sessionsRoot, ws.name);
    let entries = [];
    try {
      entries = readdirSync(wsDir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const s of entries) {
      if (!s.isDirectory()) continue;
      try {
        const meta = JSON.parse(readFileSync(join(wsDir, s.name, 'session.json'), 'utf8'));
        const paths = [meta.workspacePaths, meta.rootPaths].flatMap((p) => (Array.isArray(p) ? p : []));
        found.push({ dir: join(wsDir, s.name), workspacePaths: paths });
      } catch {
        // not a readable session; skip
      }
    }
  }
  return selectSessions(found, projectRoot);
}

/**
 * Credit records of the given sessions. A session whose messages file is missing or unreadable is
 * skipped; unreadable lines are skipped by the parser.
 * @returns {{timestamp:number,credits:number}[]}
 */
export function readCreditRecords(sessions) {
  const records = [];
  for (const s of sessions) {
    try {
      records.push(...parseCreditRecords(readFileSync(join(s.dir, 'messages.jsonl'), 'utf8')));
    } catch {
      // session without readable messages; skip
    }
  }
  return records;
}

/** The folder name Claude Code gives a project: every character that is not a letter or digit becomes a dash. */
export const claudeFolderName = (projectRoot) => String(projectRoot).replace(/[^A-Za-z0-9]/g, '-');

const CLAUDE_MAX_DEPTH = 3;

function listJsonl(dir, depth, out) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isFile() && e.name.endsWith('.jsonl')) out.push(p);
    else if (e.isDirectory() && depth < CLAUDE_MAX_DEPTH) listJsonl(p, depth + 1, out);
  }
}

/**
 * Claude Code session files that may belong to the project (BR1.2): every `.jsonl` file, to a depth of
 * 3 folders (subagent files sit deeper than the session file), in the subfolders of `claudeRoot` whose
 * name starts with the project root written the way Claude Code names its folders. Each record is judged
 * again by its own working folder in `readClaudeUsage`. Sorted, so a run is repeatable.
 * @returns {string[]}
 */
export function findClaudeSessions(claudeRoot, projectRoot) {
  const prefix = claudeFolderName(projectRoot.replace(/[\\/]+$/, ''));
  let entries;
  try {
    entries = readdirSync(claudeRoot, { withFileTypes: true });
  } catch {
    return [];
  }
  const files = [];
  for (const e of entries) {
    if (e.isDirectory() && e.name.startsWith(prefix)) listJsonl(join(claudeRoot, e.name), 0, files);
  }
  return files.sort();
}

const CHUNK = 1 << 20;

/**
 * Read a file line by line without holding it whole: `onLine(line)` for every line that ends in a line
 * end. A last line with no line end is still being written and is not passed on (BR1.5).
 * @returns {{unfinished:boolean}}
 */
export function forEachLine(file, onLine) {
  const fd = openSync(file, 'r');
  try {
    const buf = Buffer.allocUnsafe(CHUNK);
    const decoder = new StringDecoder('utf8');
    let rest = '';
    for (;;) {
      const n = readSync(fd, buf, 0, CHUNK, null);
      if (n === 0) break;
      rest += decoder.write(buf.subarray(0, n));
      let at;
      let from = 0;
      while ((at = rest.indexOf('\n', from)) !== -1) {
        onLine(rest.slice(from, at));
        from = at + 1;
      }
      rest = rest.slice(from);
    }
    return { unfinished: (rest + decoder.end()).trim() !== '' };
  } finally {
    closeSync(fd);
  }
}

/**
 * Claude Code usage and file writes of the project from the given session files. Each file is read as a
 * stream; a file that cannot be read is skipped and counted; a line that is not valid JSON is skipped and
 * counted. A record counts when its own working folder is the project root or inside it; a record that is
 * repeated (same session id and message id) counts once (the highest output wins).
 * @param {string[]} files from `findClaudeSessions`
 * @param {string} projectRoot
 * @returns {{records:object[], writes:object[], skippedFiles:number, skippedLines:number, firstUnreadable:string|null}}
 */
export function readClaudeUsage(files, projectRoot) {
  const all = [];
  const writes = [];
  let skippedFiles = 0;
  let skippedLines = 0;
  let firstUnreadable = null;
  for (const f of files) {
    const scan = createScan();
    try {
      forEachLine(f, (line) => scanLine(scan, line));
    } catch {
      skippedFiles++;
      if (firstUnreadable === null) firstUnreadable = f;
      continue;
    }
    skippedLines += scan.badLines;
    for (const r of scan.records) all.push(r);
    for (const w of scanWrites(scan)) writes.push(w);
  }
  const records = dedupeRecords(all.filter((r) => !isEmptyRecord(r) && insideProject(r.cwd, projectRoot))).sort((a, b) => a.time - b.time);
  return { records, writes: writes.sort((a, b) => a.timestamp - b.timestamp), skippedFiles, skippedLines, firstUnreadable };
}

/**
 * The adjustments in effect (FR2.1): `adjustFile` when given, else `aidlc/stage-credits-adjustments.json`
 * when it exists, else none. An unreadable or invalid file is an error, never skipped (FR2.5).
 * @returns {{adjustments:Map<string,Map<string,{multiplier:number}>>|null}|{error:string}}
 */
export function loadAdjustments({ projectDir, adjustFile, keepBasis = false }) {
  const base = projectDir === undefined ? process.cwd() : projectDir;
  const given = adjustFile !== undefined;
  const label = given ? adjustFile : PROJECT_ADJUST_FILE;
  const path = given ? resolve(base, adjustFile) : join(base, PROJECT_ADJUST_FILE);
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch (err) {
    if (!given && err && err.code === 'ENOENT') return { adjustments: null };
    return { error: `Adjustments file ${label} cannot be read.` };
  }
  const r = parseAdjustments(text, label, { keepBasis });
  return r.error ? r : { adjustments: r.adjustments };
}

/**
 * Write the adjustments file in one step (FR5.2): the text goes to a temporary file beside it, which
 * is then renamed over the target, so a failure leaves the old file whole. The folder is made when
 * missing. The temporary file is removed on failure.
 * @returns {{}|{error:string}}
 */
export function writeAdjustments(file, text) {
  const tmp = `${file}.tmp-${process.pid}`;
  try {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(tmp, text);
    renameSync(tmp, file);
    return {};
  } catch (err) {
    try {
      rmSync(tmp, { force: true });
    } catch {
      // nothing more to clean up
    }
    return { error: `Cannot write ${file}: ${err && err.message ? err.message : err}` };
  }
}

function listFilesUnder(dir, base, out) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch (err) {
    if (err && err.code === 'ENOENT') return;
    throw err;
  }
  for (const e of entries) {
    if (e.name.startsWith('.aidlc-')) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) listFilesUnder(p, base, out);
    else if (e.isFile()) out.push(relative(base, p).split(sep).join('/'));
  }
}

/**
 * Regular files of a stage in an intent folder (FR4.2a): everything under `<phase>/<stage>/` and
 * `construction/<unit>/<stage>/`, relative to the intent folder, sorted. Folders starting with
 * `.aidlc-` are skipped. Throws on a read error other than a missing folder.
 * @returns {string[]}
 */
export function stageArtifactFiles(intentDirPath, stage) {
  const out = [];
  let tops;
  try {
    tops = readdirSync(intentDirPath, { withFileTypes: true });
  } catch (err) {
    if (err && err.code === 'ENOENT') return [];
    throw err;
  }
  for (const t of tops) {
    if (!t.isDirectory() || t.name.startsWith('.aidlc-')) continue;
    listFilesUnder(join(intentDirPath, t.name, stage), intentDirPath, out);
    if (t.name === 'construction') {
      for (const u of readdirSync(join(intentDirPath, t.name), { withFileTypes: true })) {
        if (u.isDirectory() && !u.name.startsWith('.aidlc-') && u.name !== stage) {
          listFilesUnder(join(intentDirPath, t.name, u.name, stage), intentDirPath, out);
        }
      }
    }
  }
  return out.sort();
}

/**
 * Commits of the project whose commit time `t` satisfies `start <= t < end` (FR4.2b). `start` and
 * `end` are milliseconds, as in the stage windows. Runs `git log` with fixed arguments and no shell.
 * When git fails or the folder is not a repository the list is empty and `warning` says why (FR4.3).
 * @returns {{commits:string[], warning?:string}}
 */
export function commitsInWindow(projectDir, start, end) {
  let text;
  try {
    text = execFileSync('git', ['log', '--format=%H %ct'], {
      cwd: projectDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (err) {
    const why = err && err.code === 'ENOENT' ? 'git is not available' : 'not a git repository or git failed';
    return { commits: [], warning: `Cannot read git history: ${why}.` };
  }
  const commits = [];
  for (const line of text.split('\n')) {
    const [hash, ct] = line.trim().split(' ');
    const t = Number(ct) * 1000;
    if (hash && Number.isFinite(t) && t >= start && t < end) commits.push(hash);
  }
  return { commits };
}

/**
 * File writes made by Kiro in the given sessions: the session's `messages.jsonl` and every
 * `sub-executions/*.jsonl` (the writes of delegated agents). A missing or unreadable file is skipped.
 * @returns {{timestamp:number, path:string}[]} oldest first
 */
export function readFileWrites(sessions) {
  const writes = [];
  for (const s of sessions) {
    const files = [join(s.dir, 'messages.jsonl')];
    try {
      const sub = join(s.dir, 'sub-executions');
      for (const f of readdirSync(sub)) if (f.endsWith('.jsonl')) files.push(join(sub, f));
    } catch {
      // no delegated agents in this session
    }
    for (const f of files) {
      try {
        writes.push(...parseFileWrites(readFileSync(f, 'utf8')));
      } catch {
        // unreadable session file; skip
      }
    }
  }
  return writes.sort((a, b) => a.timestamp - b.timestamp);
}

/**
 * The project's git history with the files each commit touched, paths relative to the project root
 * (`--relative`). Runs `git log` with fixed arguments and no shell. When git fails or the folder is not
 * a repository the history is empty and `warning` says why.
 * @returns {{history:{hash:string,time:number,files:string[]}[], warning?:string}}
 */
export function readGitHistory(projectDir) {
  let text;
  try {
    text = execFileSync('git', ['log', `--format=${GIT_LOG_MARK}%H %ct`, '--name-only', '--relative', '--no-renames'], {
      cwd: projectDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch (err) {
    const why = err && err.code === 'ENOENT' ? 'git is not available' : 'not a git repository or git failed';
    return { history: [], warning: `Cannot read git history: ${why}.` };
  }
  return { history: parseGitLog(text) };
}

/** True when the folder exists. */
export function folderExists(p) {
  return existsSync(p);
}

/**
 * The project description for the dashboard: the "Product Purpose" section of `PRODUCT.md` at the
 * project root, as plain text (markdown code marks and links removed) without its "Success:" sentence.
 * Returns '' when the file or the section is missing or empty.
 * @param {string} projectRoot
 * @returns {string}
 */
export function readProjectDescription(projectRoot) {
  let text;
  try {
    text = readFileSync(join(projectRoot, 'PRODUCT.md'), 'utf8');
  } catch {
    return '';
  }
  const m = /^##\s+Product Purpose\s*\r?\n([\s\S]*?)(?=^#{1,2}\s|(?![\s\S]))/m.exec(text);
  if (!m) return '';
  const paragraph = m[1].replace(/<!--[\s\S]*?-->/g, '').trim().split(/\r?\n\s*\r?\n/)[0] ?? '';
  return paragraph
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_]/g, '')
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !/^Success:/i.test(sentence))
    .join(' ')
    .trim();
}

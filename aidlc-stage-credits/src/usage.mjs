// The one shared collection step (BR3.7): report, dashboard, export and calibrate read the usage of
// both tools through `collectUsage`. Reads files, makes no network request (BR1.1); the only file it
// writes is the project's Claude Code history file, unless the person leaves it out.
import { findClaudeSessions, findSessions, folderExists, readClaudeUsage, readCreditRecords, readFileWrites } from './project.mjs';
import { loadHistory, mergeHistory, saveHistory, serializeHistory } from './history.mjs';

/**
 * The warning for skipped Claude Code files and lines (BR1.5): counts and the first unreadable path,
 * never the content of a line. Empty when nothing was skipped.
 */
export function skippedWarning({ skippedFiles, skippedLines, firstUnreadable }) {
  if (skippedFiles === 0 && skippedLines === 0) return '';
  const parts = [];
  if (skippedFiles > 0) parts.push(`${skippedFiles} file${skippedFiles === 1 ? '' : 's'}`);
  if (skippedLines > 0) parts.push(`${skippedLines} line${skippedLines === 1 ? '' : 's'}`);
  return `Warning: skipped ${parts.join(' and ')} of Claude Code session data that could not be read` + (firstUnreadable ? `; first unreadable file: ${firstUnreadable}.` : '.');
}

/**
 * Read the usage of every tool that has data for the project.
 * - Kiro is present when a Kiro session of the project exists (as before).
 * - Claude Code is present when at least one usage record belongs to the project, read from its own
 *   session files or kept in the project's history file.
 * With `history` (`{file}`), the Claude Code records read now are added to the history file, and the records
 * that only the history still has (Claude Code removed its session files) are used with the rest. A history
 * file that cannot be used is left as it is, with a warning. With neither tool, the result is `{error}`
 * naming both folders (BR3.8).
 * @param {{sessionsRoot?:string, claudeRoot?:string, projectRoot:string, history?:{file:string}|null}} opts
 * @returns {{error:string}|{kiro:{present:boolean, sessions:object[], records:object[], writes:object[]},
 *   claude:{present:boolean, files:string[], records:object[], writes:object[]}, warning:string}}
 */
export function collectUsage({ sessionsRoot, claudeRoot, projectRoot, history = null }) {
  let kiro = { present: false, sessions: [], records: [], writes: [] };
  if (sessionsRoot !== undefined && folderExists(sessionsRoot)) {
    const sessions = findSessions(sessionsRoot, projectRoot);
    if (sessions.length > 0) kiro = { present: true, sessions, records: readCreditRecords(sessions), writes: readFileWrites(sessions) };
  }
  let claude = { present: false, files: [], records: [], writes: [] };
  let skipped = { skippedFiles: 0, skippedLines: 0, firstUnreadable: null };
  if (claudeRoot !== undefined && folderExists(claudeRoot)) {
    const files = findClaudeSessions(claudeRoot, projectRoot);
    if (files.length > 0) {
      const r = readClaudeUsage(files, projectRoot);
      skipped = r;
      claude = { present: r.records.length > 0, files, records: r.records, writes: r.writes };
    }
  }
  const notes = [];
  if (history) {
    const h = loadHistory(history.file);
    if (h.error) notes.push(h.error);
    else {
      const m = mergeHistory(claude.records, h.rows);
      if (m.rows.length > 0) {
        const text = serializeHistory(m.rows);
        if (!h.exists || text !== h.text) {
          const err = saveHistory(history.file, m.rows);
          if (err) notes.push(`Warning: ${err}`);
          else if (!h.exists) notes.push(`Note: saved the Claude Code usage of this project in ${history.file} (${m.rows.length} records), so the figures survive when Claude Code removes its own old session files. Use --no-history to leave it out.`);
        }
      }
      if (m.recovered > 0) notes.push(`Note: ${m.recovered} Claude Code records are no longer in Claude Code's own session files; they come from ${history.file}.`);
      claude = { ...claude, present: m.records.length > 0, records: m.records };
    }
  }
  if (!kiro.present && !claude.present) {
    return {
      error:
        `No usage found for ${projectRoot}. Looked for Kiro sessions in ${sessionsRoot ?? '(no folder given)'} ` +
        `and Claude Code sessions in ${claudeRoot ?? '(no folder given)'}.`,
    };
  }
  const warning = [claude.present ? skippedWarning(skipped) : '', ...notes].filter((x) => x !== '').join('\n');
  return { kiro, claude, warning };
}

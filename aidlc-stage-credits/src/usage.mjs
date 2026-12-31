// The one shared collection step (BR3.7): report, dashboard, export and calibrate read the usage of
// both tools through `collectUsage`. Reads files; writes nothing, makes no network request (BR1.1).
import { findClaudeSessions, findSessions, folderExists, readClaudeUsage, readCreditRecords, readFileWrites } from './project.mjs';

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
 * - Claude Code is present when at least one usage record belongs to the project.
 * With neither, the result is `{error}` naming both folders (BR3.8).
 * @param {{sessionsRoot?:string, claudeRoot?:string, projectRoot:string}} opts
 * @returns {{error:string}|{kiro:{present:boolean, sessions:object[], records:object[], writes:object[]},
 *   claude:{present:boolean, files:string[], records:object[], writes:object[]}, warning:string}}
 */
export function collectUsage({ sessionsRoot, claudeRoot, projectRoot }) {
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
  if (!kiro.present && !claude.present) {
    return {
      error:
        `No usage found for ${projectRoot}. Looked for Kiro sessions in ${sessionsRoot ?? '(no folder given)'} ` +
        `and Claude Code sessions in ${claudeRoot ?? '(no folder given)'}.`,
    };
  }
  return { kiro, claude, warning: claude.present ? skippedWarning(skipped) : '' };
}

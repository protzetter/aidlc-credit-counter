// The three actions: report, export and combine. Each takes its folders and options and returns
// `{ stdout, stderr, exitCode }`; none prints or ends the process (BR6.3). Only `runExport` writes a
// file, the one the person names (BR3.1, BR8.1).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { userInfo } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';
import { applyAdjustments } from './adjust.mjs';
import { OUTSIDE, attribute, formatReport, parseStageWindows } from './lib.mjs';
import { DEFAULT_SCOPE, loadRates, resolveHours } from './rates.mjs';
import { complexityPoints, levelFor } from './complexity.mjs';
import { buildExport, parseExport, serializeExport } from './exportfile.mjs';
import {
  attributeIntents,
  computeHours,
  formatIntentsReport,
  hoursHeadline,
  stageElapsedHours,
} from './intents.mjs';
import {
  findProjectRoot,
  commitsInWindow,
  findSessions,
  folderExists,
  intentsDir,
  listIntents,
  loadAdjustments,
  readActiveIntent,
  readActiveSpace,
  readAudit,
  readCreditRecords,
  readIntentAudits,
  readIntentScopes,
  readRequirementIdCount,
  stageArtifactFiles,
} from './project.mjs';

const fail = (message, exitCode = 1) => ({ stdout: '', stderr: message, exitCode });

/**
 * Apply the adjustments to computed hours (FR1.2, FR2.1, FR3.3). With `noAdjust` the file is not read
 * and every multiplier is 1. A bad file is an error (FR2.5); unmatched entries are warnings (FR2.6).
 * @returns {{hours:object, warnings:string[]}|{error:string}}
 */
function adjustHours(root, hours, { adjustFile, noAdjust }) {
  if (noAdjust) return asHours(applyAdjustments(hours, null));
  const loaded = loadAdjustments({ projectDir: root, adjustFile });
  if (loaded.error) return { error: loaded.error };
  return asHours(applyAdjustments(hours, loaded.adjustments));
}

const asHours = (a) => ({ hours: { rows: a.rows, total: a.total }, warnings: a.warnings });

/** Complexity level of an intent (FR1), or null when it has no requirement IDs to count. */
function levelOfIntent(root, space, intent, auditText, limits) {
  const ids = readRequirementIdCount(root, space, intent);
  if (ids === null) return null;
  return levelFor(complexityPoints(parseStageWindows(auditText), ids), limits);
}

/**
 * Steps 1 to 6 of the report workflow: find the project, read the data, add up the credits.
 * @returns {{error:string}|{intent:string,sessionCount:number,recordCount:number,
 *            totals:{stages:{stage:string,credits:number}[],outside:number,total:number}}}
 */
function collectRun({ startDir, sessionsRoot, now, ratesFile, adjustFile, noAdjust }) {
  const root = findProjectRoot(startDir);
  if (root === null) return { error: `No AI-DLC project found at or above ${startDir}.` };
  if (!folderExists(sessionsRoot)) return { error: `No Kiro data found: ${sessionsRoot} does not exist.` };
  const space = readActiveSpace(root);
  const { intent, file } = readActiveIntent(root, space);
  if (intent === '') return { error: `No active AI-DLC intent found at ${file}.` };
  const audit = readAudit(root, space, intent);
  if (audit.files.length === 0) return { error: `No audit file found in ${audit.dir}.` };
  const sessions = findSessions(sessionsRoot, root);
  if (sessions.length === 0) return { error: `No Kiro sessions found for ${root} in ${sessionsRoot}.` };
  const records = readCreditRecords(sessions);
  const windows = parseStageWindows(audit.text, now);
  const loaded = loadRates({ projectDir: root, ratesFile });
  if (loaded.error) return { error: loaded.error };
  const scope = readIntentScopes(root, space).get(intent) ?? DEFAULT_SCOPE;
  const level = levelOfIntent(root, space, intent, audit.text, loaded.limits);
  const hours = computeHours(
    [{ intent, text: audit.text }],
    new Map([[intent, scope]]),
    loaded.rates,
    new Map([[intent, level]]),
  );
  const adjusted = adjustHours(root, hours, { adjustFile, noAdjust });
  if (adjusted.error) return { error: adjusted.error };
  return {
    intent,
    scope,
    level,
    hours: adjusted.hours,
    warnings: adjusted.warnings,
    elapsed: stageElapsedHours(parseStageWindows(audit.text)),
    sessionCount: sessions.length,
    recordCount: records.length,
    totals: attribute(windows, records),
  };
}

function reportText(run) {
  return (
    `${hoursHeadline(run.hours.total)}\n` +
    `Intent: ${run.intent} (${run.level ?? 'no complexity'})   Sessions: ${run.sessionCount}   Credit records: ${run.recordCount}\n` +
    formatReport(run.totals) +
    `\nHours (estimate): manual ${run.hours.total.manual.toFixed(2)}, actual ${run.hours.total.actual.toFixed(2)}, saved ${run.hours.total.saved.toFixed(2)}; ` +
    `adjusted manual ${run.hours.total.adjManual.toFixed(2)}, adjusted saved ${run.hours.total.adjSaved.toFixed(2)}`
  );
}

/**
 * Report action: one combined table (intent, stage, credits) for all intents of the active space,
 * or only the named ones. Writes nothing. A warning for an intent left out (no audit file) goes to
 * stderr, so the table on stdout stays clean.
 * @param {{startDir:string, sessionsRoot:string, intents?:string[], now?:number}} opts
 * @returns {{stdout:string, stderr:string, exitCode:number}}
 */
export function runReport({ startDir, sessionsRoot, intents = [], ratesFile, adjustFile, noAdjust = false }) {
  const root = findProjectRoot(startDir);
  if (root === null) return fail(`No AI-DLC project found at or above ${startDir}.`);
  if (!folderExists(sessionsRoot)) return fail(`No Kiro data found: ${sessionsRoot} does not exist.`);
  const space = readActiveSpace(root);
  const existing = listIntents(root, space);
  if (existing.length === 0) return fail(`No AI-DLC intents found in ${intentsDir(root, space)}.`);
  const unknown = intents.filter((n) => !existing.includes(n));
  if (unknown.length > 0) {
    return fail(`Unknown intent: ${unknown.join(', ')}. Intents that exist: ${existing.join(', ')}.`);
  }
  const selected = intents.length === 0 ? existing : existing.filter((n) => intents.includes(n));
  const { audits, missing } = readIntentAudits(root, space, selected);
  if (audits.length === 0) {
    return fail(`No audit file found for any intent in ${intentsDir(root, space)}.`);
  }
  const loaded = loadRates({ projectDir: root, ratesFile });
  if (loaded.error) return fail(loaded.error);
  const sessions = findSessions(sessionsRoot, root);
  if (sessions.length === 0) return fail(`No Kiro sessions found for ${root} in ${sessionsRoot}.`);
  const records = readCreditRecords(sessions);
  const totals = attributeIntents(audits, records);
  const levels = new Map(audits.map((a) => [a.intent, levelOfIntent(root, space, a.intent, a.text, loaded.limits)]));
  const computed = computeHours(audits, readIntentScopes(root, space), loaded.rates, levels);
  const adjusted = adjustHours(root, computed, { adjustFile, noAdjust });
  if (adjusted.error) return fail(adjusted.error);
  const hours = adjusted.hours;
  const warnings = [
    ...missing.map((n) => `Warning: intent ${n} has no audit file and is left out.`),
    ...adjusted.warnings,
  ].join('\n');
  return {
    stdout:
      `${hoursHeadline(hours.total)}\n` +
      `Intents: ${audits.length}   Sessions: ${sessions.length}   Credit records: ${records.length}\n` +
      formatIntentsReport(totals, hours),
    stderr: warnings,
    exitCode: 0,
  };
}


function osUserName() {
  try {
    return userInfo().username;
  } catch {
    return '';
  }
}

/**
 * Export action: the report, plus one file (JSON or CSV by its ending) with the run's figures.
 * @param {{startDir:string, sessionsRoot:string, file:string, person?:string, force?:boolean,
 *          now?:number, toolVersion:string, defaultPerson?:string}} opts
 *   `person` undefined means the computer's user name (or `defaultPerson`, for tests).
 * @returns {{stdout:string, stderr:string, exitCode:number}}
 */
export function runExport({
  startDir,
  sessionsRoot,
  file,
  person,
  force = false,
  now = Date.now(),
  toolVersion,
  defaultPerson,
  ratesFile,
  adjustFile,
  noAdjust = false,
}) {
  const run = collectRun({ startDir, sessionsRoot, now, ratesFile, adjustFile, noAdjust });
  if ('error' in run) return fail(run.error);
  const lower = String(file).toLowerCase();
  const format = lower.endsWith('.json') ? 'json' : lower.endsWith('.csv') ? 'csv' : null;
  if (format === null) return fail('Export file must end in .json or .csv.');
  const name = (person === undefined ? (defaultPerson ?? osUserName()) : person).trim();
  if (name === '') return fail('Person name is empty.');
  const target = resolve(startDir, file);
  if (existsSync(target) && !force) return fail(`${file} exists; use --force to replace it.`);
  const exp = buildExport({
    toolVersion,
    person: name,
    intent: run.intent,
    scope: run.scope,
    complexity: run.level ?? '',
    elapsed: run.elapsed,
    multipliers: new Map(run.hours.rows.map((r) => [r.stage, r.multiplier])),
    exportedAt: new Date(now).toISOString(),
    totals: run.totals,
  });
  try {
    writeFileSync(target, serializeExport(exp, format), { flag: force ? 'w' : 'wx' });
  } catch (err) {
    if (err && err.code === 'EEXIST') return fail(`${file} exists; use --force to replace it.`);
    return fail(`Cannot write ${file}: ${err && err.message ? err.message : err}`);
  }
  return { stdout: `${reportText(run)}\n\nExport written to ${file}`, stderr: run.warnings.join('\n'), exitCode: 0 };
}

const h2 = (n) => n.toFixed(2);

/**
 * Hours block of the combined report: manual hours from the rates in effect and each export's
 * scope and (v3) complexity level, actual hours from the export, saved = manual - actual. A v2 export
 * or a v3 one with an empty level has no complexity (medium figures). A v1 export has no scope and no
 * hours: its figures are blank and it is left out of the totals (FR5.3).
 */
function combineHours(byIntent, rates, noAdjust = false) {
  const rows = [];
  let manual = 0;
  let adjManual = 0;
  let actual = 0;
  let noRateCount = 0;
  let noComplexityCount = 0;
  let leftOut = 0;
  for (const intent of [...byIntent.keys()].sort(byText)) {
    for (const e of byIntent.get(intent).sort((x, y) => byText(x.person, y.person))) {
      if (e.format_version < 2) {
        leftOut++;
        rows.push([intent, e.person, '', '', '', '', '', '', '']);
        continue;
      }
      const level = e.format_version >= 3 && e.complexity ? e.complexity : null;
      if (level === null) noComplexityCount++;
      let m = 0;
      let am = 0;
      let a = 0;
      let flag = '';
      for (const st of e.stages) {
        const r = resolveHours(rates, e.scope, st.stage, level);
        if (r.noRate) {
          noRateCount++;
          flag = ' no rate';
        }
        m += r.hours;
        // Multiplier from the export (v4; 1 for older files), or 1 with --no-llm-adjust (FR6.2, FR6.3).
        am += r.hours * (noAdjust ? 1 : (st.multiplier ?? 1));
        a += st.elapsed_hours;
      }
      manual += m;
      adjManual += am;
      actual += a;
      rows.push([intent, e.person, e.scope, level ?? 'no complexity', h2(m) + flag, h2(a), h2(m - a), h2(am), h2(am - a)]);
    }
  }
  const head = ['intent', 'person', 'scope', 'complexity', 'manual h', 'actual h', 'saved h', 'adj manual h', 'adj saved h'];
  const total = ['', 'TEAM TOTAL', '', '', h2(manual), h2(actual), h2(manual - actual), h2(adjManual), h2(adjManual - actual)];
  const all = [head, ...rows, total];
  const w = head.map((_, i) => Math.max(...all.map((r) => r[i].length)));
  const line = (r) => r.map((c, i) => (i < 4 ? c.padEnd(w[i]) : c.padStart(w[i]))).join('  ');
  const rule = line(w.map((n) => '-'.repeat(n)));
  const out = [
    leftOut === rows.length
      ? 'Estimated hours saved: not available (no export has hours).'
      : hoursHeadline({
          manual,
          actual,
          saved: manual - actual,
          noRateCount,
          noComplexityCount,
          adjManual,
          adjSaved: adjManual - actual,
        }),
    line(head),
    rule,
    ...rows.map(line),
    rule,
    line(total),
  ];
  if (leftOut > 0) {
    out.push(`${leftOut} file${leftOut === 1 ? '' : 's'} left out of the hours figures (v1 exports have no scope or hours).`);
  }
  return out.join('\n');
}

const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Combine action: read export files and print one section per intent. Writes nothing.
 * Exit code 2 when any file was skipped; 1 when no file is named.
 * @param {{startDir:string, files:string[]}} opts
 * @returns {{stdout:string, stderr:string, exitCode:number}}
 */
export function runCombine({ startDir, files, ratesFile, noAdjust = false }) {
  if (!files || files.length === 0) return fail('No export files given.');
  const projectRoot = findProjectRoot(startDir);
  const loaded = loadRates({ projectDir: projectRoot === null ? undefined : projectRoot, ratesFile });
  if (loaded.error) return fail(loaded.error);
  const skipped = [];
  const usable = [];
  const seen = new Set();
  for (const file of files) {
    const abs = resolve(startDir, file);
    if (seen.has(abs)) continue;
    seen.add(abs);
    let text;
    try {
      text = readFileSync(abs, 'utf8');
    } catch {
      skipped.push({ file, reason: 'the file cannot be read' });
      continue;
    }
    const r = parseExport(text);
    if (r.reason) skipped.push({ file, reason: r.reason });
    else usable.push({ file, exp: r.export });
  }
  const warnings = skipped.map((s) => `Warning: ${s.file} skipped: ${s.reason}.`).join('\n');
  const exitCode = skipped.length > 0 ? 2 : 0;
  if (usable.length === 0) return { stdout: '', stderr: warnings, exitCode: 2 };

  // Newest export per (person, intent); a tie goes to the file path that sorts last (BR4.1).
  const best = new Map();
  const ignored = [];
  for (const u of usable) {
    const key = JSON.stringify([u.exp.person, u.exp.intent]);
    const cur = best.get(key);
    if (!cur) {
      best.set(key, u);
      continue;
    }
    const a = Date.parse(u.exp.exported_at);
    const b = Date.parse(cur.exp.exported_at);
    const newWins = a > b || (a === b && byText(u.file, cur.file) > 0);
    const [winner, loser] = newWins ? [u, cur] : [cur, u];
    best.set(key, winner);
    ignored.push({ file: loser.file, lostTo: winner.file });
  }
  // A file ignored by one that was itself ignored later points at the final winner.
  const finalFile = (f) => {
    let cur = f;
    for (const i of ignored) if (i.file === cur) cur = i.lostTo;
    return cur;
  };

  const byIntent = new Map();
  for (const u of best.values()) {
    if (!byIntent.has(u.exp.intent)) byIntent.set(u.exp.intent, []);
    byIntent.get(u.exp.intent).push(u.exp);
  }
  const sections = [];
  for (const intent of [...byIntent.keys()].sort(byText)) {
    const exps = byIntent.get(intent).sort((x, y) => byText(x.person, y.person));
    const people = exps.map((e) => e.person);
    const order = [];
    for (const e of exps) for (const s of e.stages) if (!order.includes(s.stage)) order.push(s.stage);
    order.push(OUTSIDE);
    const credits = (e, stage) =>
      stage === OUTSIDE ? e.outside : (e.stages.find((s) => s.stage === stage)?.credits ?? 0);
    const rows = [];
    for (const stage of order) for (const e of exps) rows.push([stage, e.person, credits(e, stage)]);
    let teamTotal = 0;
    for (const e of exps) teamTotal += e.stages.reduce((a, s) => a + s.credits, 0) + e.outside;
    const w1 = Math.max('stage'.length, ...rows.map((r) => r[0].length));
    const w2 = Math.max('person'.length, ...people.map((p) => p.length));
    const line = (a, b, c) => `${a.padEnd(w1)}  ${b.padEnd(w2)}  ${c.padStart(10)}`;
    const out = [
      `Intent: ${intent}`,
      line('stage', 'person', 'credits'),
      line('-'.repeat(w1), '-'.repeat(w2), '-'.repeat(10)),
      ...rows.map((r) => line(r[0], r[1], r[2].toFixed(3))),
      line('-'.repeat(w1), '-'.repeat(w2), '-'.repeat(10)),
      line('TEAM TOTAL', '', teamTotal.toFixed(3)),
    ];
    sections.push(out.join('\n'));
  }
  const parts = [sections.join('\n\n'), combineHours(byIntent, loaded.rates, noAdjust)];
  if (ignored.length > 0) {
    parts.push(
      ['Ignored (a newer export exists for the same person and intent):']
        .concat(ignored.map((i) => `  ${i.file} (newer: ${finalFile(i.lostTo)})`))
        .join('\n'),
    );
  }
  return { stdout: parts.join('\n\n'), stderr: warnings, exitCode };
}

/**
 * Artifacts action: for each stage of the active intent (or the named ones), list the files in the
 * stage's folders and the git commits made inside the stage's time windows, so Kiro can judge the
 * stage's content (FR4.1 to FR4.4). Read-only: writes nothing (NFR5). A stage with neither prints
 * `no readable artifact`; a git problem is a warning on stderr, never a failure (FR4.3).
 * @param {{startDir:string, intents?:string[]}} opts
 * @returns {{stdout:string, stderr:string, exitCode:number}}
 */
export function runArtifacts({ startDir, intents = [] }) {
  const root = findProjectRoot(startDir);
  if (root === null) return fail(`No AI-DLC project found at or above ${startDir}.`);
  const space = readActiveSpace(root);
  let names = intents;
  if (names.length === 0) {
    const { intent, file } = readActiveIntent(root, space);
    if (intent === '') return fail(`No active AI-DLC intent found at ${file}.`);
    names = [intent];
  } else {
    const existing = listIntents(root, space);
    const unknown = names.filter((n) => !existing.includes(n));
    if (unknown.length > 0) {
      return fail(`Unknown intent: ${unknown.join(', ')}. Intents that exist: ${existing.join(', ')}.`);
    }
  }
  const out = [];
  const warnings = new Set();
  for (const intent of names) {
    const audit = readAudit(root, space, intent);
    if (audit.files.length === 0) {
      warnings.add(`Warning: intent ${intent} has no audit file and is left out.`);
      continue;
    }
    const intentPath = join(intentsDir(root, space), intent);
    out.push(`Intent: ${intent}`, `Folder: ${relative(root, intentPath).split(sep).join('/')}`);
    const byStage = new Map();
    for (const w of parseStageWindows(audit.text)) {
      if (!byStage.has(w.stage)) byStage.set(w.stage, []);
      byStage.get(w.stage).push(w);
    }
    for (const [stage, windows] of byStage) {
      let files = [];
      try {
        files = stageArtifactFiles(intentPath, stage);
      } catch (err) {
        warnings.add(`Warning: cannot list files of stage ${stage}: ${err && err.message ? err.message : err}`);
      }
      const commits = [];
      for (const w of windows) {
        const c = commitsInWindow(root, w.start, w.end);
        if (c.warning) warnings.add(`Warning: ${c.warning}`);
        for (const h of c.commits) if (!commits.includes(h)) commits.push(h);
      }
      out.push('', `Stage: ${stage}`);
      if (files.length === 0 && commits.length === 0) out.push('  no readable artifact');
      if (files.length > 0) out.push('  files:', ...files.map((f) => `    ${f}`));
      if (commits.length > 0) out.push('  commits:', ...commits.map((h) => `    ${h}`));
    }
    out.push('');
  }
  return { stdout: out.join('\n').trimEnd(), stderr: [...warnings].join('\n'), exitCode: 0 };
}

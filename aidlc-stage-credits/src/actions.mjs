// The three actions: report, export and combine. Each takes its folders and options and returns
// `{ stdout, stderr, exitCode }`; none prints or ends the process (BR6.3). Only `runExport` writes a
// file, the one the person names (BR3.1, BR8.1).
import { existsSync, linkSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { userInfo } from 'node:os';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import {
  PROJECT_ADJUST_FILE,
  applyAdjustments,
  clampMultiplier,
  extractReply,
  mergeAdjustments,
  serializeAdjustments,
} from './adjust.mjs';
import { DEFAULT_TIMEOUT_SECONDS, buildPrompt, runAssistant, splitCommand } from './assistant.mjs';
import { OUTSIDE, attribute, parseStageWindows, stageIdleMs } from './lib.mjs';
import { BUILT_IN_RATES, DEFAULT_CREDIT_COST, DEFAULT_SCOPE, PROJECT_RATES_FILE, loadRates, parseRates, resolveHours } from './rates.mjs';
import { DEFAULT_LIMITS } from './complexity.mjs';
import { PRICES_AS_OF, PRICE_ORIGIN, formatDollars, kiroPico } from './prices.mjs';
import { cacheReadShare, freshTokens } from './claude.mjs';
import { collectUsage } from './usage.mjs';
import { historyPath } from './history.mjs';
import { factorFor } from './cocomo.mjs';
import { complexityPoints, levelFor } from './complexity.mjs';
import { buildExport, parseExport, serializeExport } from './exportfile.mjs';
import { escapeHtml, renderPage, renderTable } from './html.mjs';
import { explainHtml, explainModel, explainText } from './explain.mjs';
import { LABELS } from './labels.mjs';
import { CHART_CSS, CHART_SCRIPT, PALETTE, SERIES_COLOURS, barChart } from './charts.mjs';
import {
  attributeIntents,
  computeHours,
  costLine,
  DOLLAR_NOTE,
  formatIntentsReport,
  formatStageUsage,
  hoursHeadline,
  partialNotes,
  reportHtml,
  reportModel,
  stageElapsedHours,
  stageSizes,
} from './intents.mjs';
import { buildDashboardData, dashboardPage, readBundle } from './dashboard.mjs';
import { readIntentProgress } from './progress.mjs';
import { changedFilesInWindows, commitsBetween, locateChanges } from './changes.mjs';
import {
  findProjectRoot,
  findSessions,
  intentsDir,
  listIntents,
  loadAdjustments,
  readActiveIntent,
  readActiveSpace,
  readAudit,
  readFileWrites,
  readGitHistory,
  readIntentAudits,
  readIntentScopes,
  readProjectDescription,
  readRequirementIdCount,
  stageArtifactFiles,
  writeAdjustments,
} from './project.mjs';

const fail = (message, exitCode = 1) => ({ stdout: '', stderr: message, exitCode });

/**
 * Apply the adjustments to computed hours (FR1.2, FR2.1, FR3.3). With `noAdjust` the file is not read
 * and every multiplier is 1. A bad file is an error (FR2.5); unmatched entries are warnings (FR2.6).
 * @returns {{hours:object, warnings:string[]}|{error:string}}
 */
function adjustHours(root, space, hours, { adjustFile, noAdjust }) {
  if (noAdjust) return { ...asHours(applyAdjustments(hours, null)), state: 'off' };
  const loaded = loadAdjustments({ projectDir: root, adjustFile });
  if (loaded.error) return { error: loaded.error };
  return { ...asHours(applyAdjustments(hours, loaded.adjustments, listIntents(root, space))), state: loaded.adjustments ? 'file' : 'none' };
}

const asHours = (a) => ({ hours: { rows: a.rows, total: a.total }, warnings: a.warnings });

/** Complexity level of an intent (FR1), or null when it has no requirement IDs to count. */
function levelOfIntent(root, space, intent, auditText, limits) {
  const ids = readRequirementIdCount(root, space, intent);
  if (ids === null) return null;
  return levelFor(complexityPoints(parseStageWindows(auditText), ids), limits);
}

/**
 * The inputs of one intent for the explanation block (FR4.1): its points split into stages and
 * requirement IDs, its level, the lines counted for COCOMO, its COCOMO figure (the sum of its stage
 * shares, which is the subtotal value) and the number of stages without a rate.
 */
function reportExplainRow(root, space, audit, level, sizes, rows, cocomoSettings, scopes) {
  const mine = rows.filter((r) => r.intent === audit.intent);
  const scope = scopes.get(audit.intent);
  const lined = [...(sizes ?? new Map()).values()].filter((n) => typeof n === 'number' && n > 0);
  const shares = mine.filter((r) => typeof r.cocomo === 'number');
  return {
    intent: audit.intent,
    scope: scope ?? DEFAULT_SCOPE,
    scopeSet: scope !== undefined,
    level: level ?? null,
    stagePoints: complexityPoints(parseStageWindows(audit.text), 0),
    idPoints: readRequirementIdCount(root, space, audit.intent),
    lines: lined.length > 0 ? lined.reduce((s, n) => s + n, 0) : null,
    cocomo: shares.length > 0 ? shares.reduce((s, r) => s + r.cocomo, 0) : null,
    factor: factorFor(cocomoSettings, mine[0]?.scope ?? scope ?? DEFAULT_SCOPE),
    noRate: mine.filter((r) => r.noRate).length,
  };
}

/**
 * Steps 1 to 6 of the report workflow: find the project, read the data, add up the credits.
 * @returns {{error:string}|{intent:string,sessionCount:number,recordCount:number,
 *            totals:{stages:{stage:string,credits:number}[],outside:number,total:number}}}
 */
function collectRun({ startDir, sessionsRoot, claudeRoot, now, ratesFile, adjustFile, noAdjust, noHistory = false }) {
  const root = findProjectRoot(startDir);
  if (root === null) return { error: `No AI-DLC project found at or above ${startDir}.` };
  const space = readActiveSpace(root);
  const { intent, file } = readActiveIntent(root, space);
  if (intent === '') return { error: `No active AI-DLC intent found at ${file}.` };
  const audit = readAudit(root, space, intent);
  if (audit.files.length === 0) return { error: `No audit file found in ${audit.dir}.` };
  const usage = collectUsage({ sessionsRoot, claudeRoot, projectRoot: root, history: noHistory ? null : { file: historyPath(root) } });
  if (usage.error) return { error: usage.error };
  const windows = parseStageWindows(audit.text, now);
  const loaded = loadRates({ projectDir: root, ratesFile });
  if (loaded.error) return { error: loaded.error };
  const scope = readIntentScopes(root, space).get(intent) ?? DEFAULT_SCOPE;
  const level = levelOfIntent(root, space, intent, audit.text, loaded.limits);
  const sizes = stageSizes([{ intent, text: audit.text }], [...usage.kiro.writes, ...usage.claude.writes], root, loaded.cocomo.lines);
  const hours = computeHours(
    [{ intent, text: audit.text }],
    new Map([[intent, scope]]),
    loaded.rates,
    new Map([[intent, level]]),
    { settings: loaded.cocomo, sizes },
  );
  const adjusted = adjustHours(root, space, hours, { adjustFile, noAdjust });
  if (adjusted.error) return { error: adjusted.error };
  const claude = usage.claude.present ? { records: usage.claude.records, prices: loaded.prices } : null;
  const totals = attribute(windows, usage.kiro.records, claude);
  if (claude) totals.tools = { kiro: usage.kiro.present, claude: true };
  return {
    intent,
    scope,
    level,
    hours: adjusted.hours,
    warnings: adjusted.warnings,
    usageWarning: usage.warning,
    elapsed: stageElapsedHours(parseStageWindows(audit.text), stageIdleMs(audit.text)),
    sessionCount: usage.kiro.sessions.length,
    recordCount: usage.kiro.records.length,
    claudeCount: usage.claude.records.length,
    creditCost: loaded.money?.creditCost ?? DEFAULT_CREDIT_COST,
    pricesAsOf: PRICES_AS_OF,
    totals,
  };
}

/** `   Claude Code tokens: 1,188,779,182 (96.8% cache read)` for the counts line, or '' when there is none. */
function tokenNote(totals) {
  const fig = totals.claude && totals.claude.total.records > 0 ? totals.claude.total : null;
  if (!fig) return '';
  const share = cacheReadShare(fig);
  const cache = fig.tokens.cacheRead;
  return `   Claude Code tokens: ${freshTokens(fig).toLocaleString('en-US')} without cache reads` + (cache > 0 ? ` (plus ${cache.toLocaleString('en-US')} cache reads${share === null ? '' : `, ${share}% of all tokens`}: context re-read from the prompt cache)` : '');
}

function reportText(run) {
  const counts = [
    ...(run.totals.tools?.kiro === false ? [] : [`Sessions: ${run.sessionCount}   Credit records: ${run.recordCount}`]),
    ...(run.claudeCount > 0 ? [`Claude Code records: ${run.claudeCount}`] : []),
  ].join('   ');
  return (
    `${hoursHeadline(run.hours.total)}\n` +
    `${costLine(run.totals, run.creditCost)}\n` +
    `Intent: ${run.intent} (${run.level ?? 'no complexity'})   ${counts}\n` +
    formatStageUsage(run.totals, { creditCost: run.creditCost }) +
    `\nHours (estimate): manual ${run.hours.total.manual.toFixed(2)}, actual ${run.hours.total.actual.toFixed(2)}, saved ${run.hours.total.saved.toFixed(2)}; ` +
    `adjusted manual ${run.hours.total.adjManual.toFixed(2)}, adjusted saved ${run.hours.total.adjSaved.toFixed(2)}`
  );
}

/**
 * The part `report` and `dashboard` share: find the project, read the intents, the credits and the rates,
 * work out the hours and the explanation. Reads only; writes nothing.
 * @returns {{error:string}|{root:string, space:string, audits:{intent:string,text:string}[], missing:string[],
 *   loaded:object, sessions:object[], records:object[], totals:object, levels:Map, sizes:Map, hours:object,
 *   warnings:string, adjustState:string, explanation:object, headline:string, summary:string}}
 */
function collectReportRun({ startDir, sessionsRoot, claudeRoot, intents = [], ratesFile, adjustFile, noAdjust = false, noHistory = false }) {
  const root = findProjectRoot(startDir);
  if (root === null) return { error: `No AI-DLC project found at or above ${startDir}.` };
  const space = readActiveSpace(root);
  const existing = listIntents(root, space);
  if (existing.length === 0) return { error: `No AI-DLC intents found in ${intentsDir(root, space)}.` };
  const unknown = intents.filter((n) => !existing.includes(n));
  if (unknown.length > 0) {
    return { error: `Unknown intent: ${unknown.join(', ')}. Intents that exist: ${existing.join(', ')}.` };
  }
  const selected = intents.length === 0 ? existing : existing.filter((n) => intents.includes(n));
  const { audits, missing } = readIntentAudits(root, space, selected);
  if (audits.length === 0) {
    return { error: `No audit file found for any intent in ${intentsDir(root, space)}.` };
  }
  const loaded = loadRates({ projectDir: root, ratesFile });
  if (loaded.error) return { error: loaded.error };
  const usage = collectUsage({ sessionsRoot, claudeRoot, projectRoot: root, history: noHistory ? null : { file: historyPath(root) } });
  if (usage.error) return { error: usage.error };
  const sessions = usage.kiro.sessions;
  const records = usage.kiro.records;
  const claude = usage.claude.present ? { records: usage.claude.records, prices: loaded.prices } : null;
  const tools = { kiro: usage.kiro.present, claude: usage.claude.present };
  const totals = attributeIntents(audits, records, claude, tools);
  const levels = new Map(audits.map((a) => [a.intent, levelOfIntent(root, space, a.intent, a.text, loaded.limits)]));
  const sizes = stageSizes(audits, [...usage.kiro.writes, ...usage.claude.writes], root, loaded.cocomo.lines);
  const scopes = readIntentScopes(root, space);
  const computed = computeHours(audits, scopes, loaded.rates, levels, {
    settings: loaded.cocomo,
    sizes,
  });
  const adjusted = adjustHours(root, space, computed, { adjustFile, noAdjust });
  if (adjusted.error) return { error: adjusted.error };
  const hours = adjusted.hours;
  const warnings = [
    ...missing.map((n) => `Warning: intent ${n} has no audit file and is left out.`),
    ...adjusted.warnings,
    ...(usage.warning ? [usage.warning] : []),
  ].join('\n');
  const creditCost = loaded.money?.creditCost ?? DEFAULT_CREDIT_COST;
  const headline = hoursHeadline(hours.total);
  const costText = costLine(totals, creditCost);
  const summary =
    `Intents: ${audits.length}` +
    (tools.kiro ? `   Sessions: ${sessions.length}   Credit records: ${records.length}` : '') +
    (tools.claude ? `   Claude Code records: ${usage.claude.records.length}` : '') +
    tokenNote(totals);
  const explanation = explainModel({
    kind: 'report',
    hoursSource: { kind: loaded.kind, builtInHours: loaded.builtInHours },
    limits: loaded.limits,
    cocomo: loaded.cocomo,
    adjustments: adjusted.state,
    rows: audits.map((a) => reportExplainRow(root, space, a, levels.get(a.intent), sizes.get(a.intent), hours.rows, loaded.cocomo, scopes)),
    rates: loaded.rates,
    stageRows: hours.rows,
    claude: tools.claude ? { ...claudeExplain(loaded, creditCost, !noHistory), kiro: tools.kiro } : null,
  });
  return { root, space, audits, missing, loaded, sessions, records, claudeRecords: usage.claude.records, tools, creditCost, totals, levels, sizes, hours, warnings, adjustState: adjusted.state, explanation, headline, costText, summary };
}

/** The Claude Code part of the explanation model: which price table is in effect, and the credit cost. */
function claudeExplain(loaded, creditCost, history) {
  return {
    origin: loaded.pricesFromFile ? 'built-in and rates file' : 'built-in',
    asOf: PRICE_ORIGIN.asOf,
    source: PRICE_ORIGIN.source,
    creditCost,
    prices: loaded.prices,
    history,
  };
}

/**
 * Dashboard action: the report's figures plus each intent's progress, written as one offline HTML page
 * (the React app and its data in one file). Same inputs, errors and warnings as `report`. The only file
 * written is the one the person names; an existing file is kept without `force`.
 * @returns {{stdout:string, stderr:string, exitCode:number}}
 */
export function runDashboard({ startDir, sessionsRoot, claudeRoot, file, intents = [], ratesFile, adjustFile, noAdjust = false, noHistory = false, force = false, toolVersion }) {
  const run = collectReportRun({ startDir, sessionsRoot, claudeRoot, intents, ratesFile, adjustFile, noAdjust, noHistory });
  if (run.error) return fail(run.error);
  const bundle = readBundle();
  if (bundle.error) return fail(bundle.error);
  const { root, space, audits, totals, hours, levels, warnings, headline, costText, summary, explanation } = run;
  const data = buildDashboardData({
    totals,
    hours,
    audits,
    scopes: readIntentScopes(root, space),
    levels,
    progress: new Map(audits.map((a) => [a.intent, readIntentProgress(root, space, a.intent)])),
    headline,
    costLine: costText,
    summary,
    explanation: explainHtml(explanation),
    description: readProjectDescription(root),
    money: run.loaded.money ?? null,
    toolVersion,
    sessions: run.sessions.length,
    creditRecords: run.records.length,
    claudeRecords: run.claudeRecords.length,
    tools: run.tools,
  });
  const written = writeHtmlFile(resolve(startDir, file), file, force, () => dashboardPage(data, bundle));
  if (written.error) return { stdout: '', stderr: [warnings, written.error].filter(Boolean).join('\n'), exitCode: 1 };
  return { stdout: `Dashboard written to ${file}: ${audits.length} intent${audits.length === 1 ? '' : 's'}.`, stderr: warnings, exitCode: 0 };
}

/**
 * Report action: one combined table (intent, stage, credits) for all intents of the active space,
 * or only the named ones. Writes nothing. A warning for an intent left out (no audit file) goes to
 * stderr, so the table on stdout stays clean.
 * @param {{startDir:string, sessionsRoot:string, intents?:string[], now?:number}} opts
 * @returns {{stdout:string, stderr:string, exitCode:number}}
 */
export function runReport({ startDir, sessionsRoot, claudeRoot, intents = [], ratesFile, adjustFile, noAdjust = false, noHistory = false, html, force: htmlForce = false }) {
  const run = collectReportRun({ startDir, sessionsRoot, claudeRoot, intents, ratesFile, adjustFile, noAdjust, noHistory });
  if (run.error) return fail(run.error);
  const { audits, totals, hours, warnings, headline, costText, summary, explanation, creditCost } = run;
  const stdout = `${headline}\n${costText}\n${summary}\n${formatIntentsReport(totals, hours, { creditCost })}\n${explainText(explanation)}`;
  if (html === undefined) return { stdout, stderr: warnings, exitCode: 0 };
  const written = writeHtmlFile(resolve(startDir, html), html, htmlForce, () =>
    reportHtml(reportModel(totals, hours, { creditCost }), {
      headline,
      cost: costText,
      summary,
      windows: new Map(audits.map((a) => [a.intent, parseStageWindows(a.text)])),
      explanation: explainHtml(explanation),
    }),
  );
  if (written.error) return { stdout, stderr: [warnings, written.error].filter(Boolean).join('\n'), exitCode: 1 };
  return { stdout, stderr: warnings, exitCode: 0 };
}

const f3 = (n) => n.toFixed(3);

/**
 * Calibrate action: one COCOMO correction factor per scope, fitted to the manual hours (FR3). It reads
 * what `report` reads, works from the uncalibrated figures (factor 1, so a rerun gives the same factors)
 * and, only with `yes`, writes `cocomo.factors` into the rates file in effect, keeping everything else.
 * @param {{startDir:string, sessionsRoot:string, ratesFile?:string, yes?:boolean}} opts
 * @returns {{stdout:string, stderr:string, exitCode:number}}
 */
export function runCalibrate({ startDir, sessionsRoot, claudeRoot, ratesFile, yes = false, noHistory = false }) {
  const root = findProjectRoot(startDir);
  if (root === null) return fail(`No AI-DLC project found at or above ${startDir}.`);
  const space = readActiveSpace(root);
  const existing = listIntents(root, space);
  if (existing.length === 0) return fail(`No AI-DLC intents found in ${intentsDir(root, space)}.`);
  const { audits } = readIntentAudits(root, space, existing);
  if (audits.length === 0) return fail(`No audit file found for any intent in ${intentsDir(root, space)}.`);
  const loaded = loadRates({ projectDir: root, ratesFile });
  if (loaded.error) return fail(loaded.error);
  const usage = collectUsage({ sessionsRoot, claudeRoot, projectRoot: root, history: noHistory ? null : { file: historyPath(root) } });
  if (usage.error) return fail(usage.error);
  const levels = new Map(audits.map((a) => [a.intent, levelOfIntent(root, space, a.intent, a.text, loaded.limits)]));
  // COCOMO lines count the file writes of both tools; tokens and dollars play no part here (BR3.7).
  const sizes = stageSizes(audits, [...usage.kiro.writes, ...usage.claude.writes], root, loaded.cocomo.lines);
  // Uncalibrated: no factor and no factors, whatever the file holds.
  const { factor: _factor, factors: _factors, ...plain } = loaded.cocomo;
  const computed = computeHours(audits, readIntentScopes(root, space), loaded.rates, levels, {
    settings: { ...plain, factors: {} },
    sizes,
  });
  const byScope = new Map();
  for (const a of audits) {
    const mine = computed.rows.filter((r) => r.intent === a.intent);
    if (mine.length === 0) continue;
    const lines = [...(sizes.get(a.intent) ?? new Map()).values()].reduce((s, n) => s + (n > 0 ? n : 0), 0);
    const manual = mine.reduce((s, r) => s + r.manual, 0);
    const cocomo = mine.reduce((s, r) => s + (typeof r.cocomo === 'number' ? r.cocomo : 0), 0);
    if (!(lines > 0 && manual > 0 && cocomo > 0)) continue;
    const scope = mine[0].scope;
    if (!byScope.has(scope)) byScope.set(scope, { scope, intents: [], lines: 0, manual: 0, cocomo: 0 });
    const g = byScope.get(scope);
    g.intents.push(a.intent);
    g.lines += lines;
    g.manual += manual;
    g.cocomo += cocomo;
  }
  if (byScope.size === 0) {
    return fail('Nothing can be calibrated: no intent has both lines written and manual hours above zero. Nothing was written.');
  }
  const groups = [...byScope.values()].sort((x, y) => byText(x.scope, y.scope));
  for (const g of groups) g.factor = g.manual / g.cocomo;
  const head = ['scope', 'intents', 'lines', LABELS.manual, LABELS.cocomo, 'factor', LABELS.linesPerHour];
  const table = groups.map((g) => [g.scope, String(g.intents.length), String(Math.round(g.lines)), h2(g.manual), h2(g.cocomo), f3(g.factor), (g.lines / (g.cocomo * g.factor)).toFixed(1)]);
  const w = head.map((t, i) => Math.max(t.length, ...table.map((r) => r[i].length)));
  const line = (r) => r.map((c, i) => (i === 0 ? c.padEnd(w[i]) : c.padStart(w[i]))).join('  ').trimEnd();
  const out = [`Calibration of ${LABELS.cocomo} to ${LABELS.manual} (lines counted ${loaded.cocomo.lines ?? 'gross'}):`, line(head), line(w.map((n) => '-'.repeat(n))), ...table.map(line)];
  out.push('Intents used:');
  for (const g of groups) out.push(`- ${g.scope}: ${g.intents.join(', ')}`);
  for (const g of groups) {
    if (g.intents.length <= 2) out.push(`Note: ${g.scope} rests on ${g.intents.length === 1 ? 'one intent' : 'two intents'}; its factor is unreliable.`);
  }
  const target =
    loaded.kind === 'flag' ? resolve(root, loaded.source) : join(root, PROJECT_RATES_FILE);
  if (!yes) {
    out.push(`Nothing written. With --yes this would write cocomo.factors to ${target}.`);
    return { stdout: out.join('\n'), stderr: '', exitCode: 0 };
  }
  let raw = {};
  if (existsSync(target)) {
    try {
      raw = JSON.parse(readFileSync(target, 'utf8').replace(/^\uFEFF/, ''));
    } catch {
      return fail(`Rates file ${target} cannot be read.`);
    }
  }
  const block = raw.cocomo && typeof raw.cocomo === 'object' ? raw.cocomo : {};
  const factors = { ...(block.factors && typeof block.factors === 'object' ? block.factors : {}) };
  for (const g of groups) factors[g.scope] = Number(g.factor.toPrecision(10));
  const next = { ...raw, cocomo: { ...block, factors } };
  const written = writeAdjustments(target, `${JSON.stringify(next, null, 2)}\n`);
  if (written.error) return fail(written.error);
  out.push(`Written: cocomo.factors in ${target}`);
  return { stdout: out.join('\n'), stderr: '', exitCode: 0 };
}

/**
 * Write the HTML page (FR5): refuse an existing file without `force`, write a temporary file beside
 * the target, then put it in place with one step (a rename; without `force` a hard link, which never
 * replaces a file that appeared meanwhile). A failure leaves an existing file whole and no temporary file.
 * @param {string} target absolute path
 * @param {string} label the name as the person typed it, for messages
 * @param {boolean} force
 * @param {() => string} build makes the page text (called after the existence check)
 * @returns {{error:string}|{}}
 */
function writeHtmlFile(target, label, force, build) {
  const exists = `${label} exists; use --force to replace it.`;
  if (existsSync(target) && !force) return { error: exists };
  const temp = join(dirname(target), `.${basename(target)}.${process.pid}.tmp`);
  try {
    writeFileSync(temp, build(), { flag: 'w' });
    if (force) renameSync(temp, target);
    else {
      try {
        linkSync(temp, target);
      } catch (err) {
        if (err && err.code === 'EEXIST') return { error: exists };
        // A file system without hard links: check again and rename.
        if (existsSync(target)) return { error: exists };
        renameSync(temp, target);
      }
    }
  } catch (err) {
    return { error: `Cannot write ${label}: ${err && err.message ? err.message : err}` };
  } finally {
    rmSync(temp, { force: true });
  }
  return {};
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
  claudeRoot,
  file,
  person,
  force = false,
  now = Date.now(),
  toolVersion,
  defaultPerson,
  ratesFile,
  adjustFile,
  noAdjust = false,
  noHistory = false,
}) {
  const run = collectRun({ startDir, sessionsRoot, claudeRoot, now, ratesFile, adjustFile, noAdjust, noHistory });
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
    cocomo: new Map(run.hours.rows.map((r) => [r.stage, r.cocomo])),
    exportedAt: new Date(now).toISOString(),
    totals: run.totals,
    creditCost: run.creditCost,
    pricesAsOf: run.pricesAsOf,
  });
  try {
    writeFileSync(target, serializeExport(exp, format), { flag: force ? 'w' : 'wx' });
  } catch (err) {
    if (err && err.code === 'EEXIST') return fail(`${file} exists; use --force to replace it.`);
    return fail(`Cannot write ${file}: ${err && err.message ? err.message : err}`);
  }
  return { stdout: `${reportText(run)}\n\nExport written to ${file}`, stderr: [...run.warnings, run.usageWarning].filter(Boolean).join('\n'), exitCode: 0 };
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
  let cocomoSum = 0;
  let cocomoN = 0;
  const data = [];
  const stageRows = [];
  for (const intent of [...byIntent.keys()].sort(byText)) {
    for (const e of byIntent.get(intent).sort((x, y) => byText(x.person, y.person))) {
      if (e.format_version < 2) {
        leftOut++;
        rows.push([intent, e.person, '', '', '', '', '', '', '', '']);
        continue;
      }
      const level = e.format_version >= 3 && e.complexity ? e.complexity : null;
      if (level === null) noComplexityCount++;
      let m = 0;
      let am = 0;
      let a = 0;
      let flag = '';
      let c = 0;
      let cn = 0;
      for (const st of e.stages) {
        // COCOMO hours come from the export (v5 only), never recomputed from the rates file (FR6.1).
        if (typeof st.cocomo_hours === 'number') {
          c += st.cocomo_hours;
          cn++;
        }
        const r = resolveHours(rates, e.scope, st.stage, level);
        if (r.noRate) {
          noRateCount++;
          flag = ' no rate';
        }
        m += r.hours;
        // Multiplier from the export (v4; 1 for older files), or 1 with --no-llm-adjust (FR6.2, FR6.3).
        const mult = noAdjust ? 1 : (st.multiplier ?? 1);
        am += r.hours * mult;
        a += st.elapsed_hours;
        stageRows.push({
          intent,
          person: e.person,
          scope: e.scope,
          level,
          stage: st.stage,
          manual: r.hours,
          actual: st.elapsed_hours,
          noRate: r.noRate,
          multiplier: mult,
          cocomo: typeof st.cocomo_hours === 'number' ? st.cocomo_hours : null,
        });
      }
      manual += m;
      adjManual += am;
      actual += a;
      cocomoSum += c;
      cocomoN += cn;
      rows.push([intent, e.person, e.scope, level ?? 'no complexity', h2(m) + flag, h2(a), h2(m - a), h2(am), cn > 0 ? h2(c) : 'n/a', h2(am - a)]);
      data.push({ intent, person: e.person, scope: e.scope, level, manual: m, actual: a, saved: m - a, adjManual: am, cocomo: cn > 0 ? c : null, adjSaved: am - a });
    }
  }
  const head = ['intent', 'person', 'scope', 'complexity', LABELS.manual, LABELS.actual, LABELS.saved, LABELS.adjManual, LABELS.cocomo, LABELS.adjSaved];
  const total = ['', 'TEAM TOTAL', '', '', h2(manual), h2(actual), h2(manual - actual), h2(adjManual), cocomoN > 0 ? h2(cocomoSum) : 'n/a', h2(adjManual - actual)];
  const headline =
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
        });
  const note = leftOut > 0 ? `${leftOut} file${leftOut === 1 ? '' : 's'} left out of the hours figures (v1 exports have no scope or hours).` : null;
  return { headline, head, rows, total, note, data, stageRows };
}

/** The text of the hours block of the combined report, from `combineHours`. */
function combineHoursText({ headline, head, rows, total, note, costText, usageNotes = [] }) {
  const all = [head, ...rows, total];
  const w = head.map((_, i) => Math.max(...all.map((r) => r[i].length)));
  const line = (r) => r.map((c, i) => (i < 4 ? c.padEnd(w[i]) : c.padStart(w[i]))).join('  ');
  const rule = line(w.map((n) => '-'.repeat(n)));
  const out = [headline, ...(costText ? [costText] : []), line(head), rule, ...rows.map(line), rule, line(total)];
  if (note) out.push(note);
  out.push(...usageNotes);
  return out.join('\n');
}

/** The text of one intent's credits section of the combined report. */
function combineSectionText(s) {
  const widths = s.head.map((h, i) => Math.max(i >= 2 ? 10 : 0, h.length, ...s.rows.map((r) => r[i].length), s.total[i].length));
  const line = (r) => r.map((c, i) => (i < 2 ? c.padEnd(widths[i]) : c.padStart(widths[i]))).join('  ').trimEnd();
  const rule = line(widths.map((n) => '-'.repeat(n)));
  return [`Intent: ${s.intent}`, line(s.head), rule, ...s.rows.map(line), rule, line(s.total)].join('\n');
}

/** Claude Code dollars of an exported figure: the dollars with the partial counts, `no price` when nothing was priced, `n/a` without data. */
function exportDollarsText(c) {
  if (!c) return 'n/a';
  const pico = BigInt(c.pico_dollars);
  if (c.unpriced_records > 0 && pico === 0n) return `${LABELS.noPrice} (${c.unpriced_records} record${c.unpriced_records === 1 ? '' : 's'})`;
  const notes = partialNotes({ unpriced: c.unpriced_records, incomplete: c.incomplete_records });
  return formatDollars(pico) + (notes.length > 0 ? ` ${LABELS.partial} (${notes.join(', ')})` : '');
}

const exportPartial = (c) => Boolean(c) && (c.unpriced_records > 0 || c.incomplete_records > 0);

/**
 * The HTML page of the combined report (FR1.2, FR3): the headline, a small summary table (the hours
 * per intent and person with the TEAM TOTAL), the graphs (credits per intent and person, hours and saved
 * hours per intent and person, and for each intent its elapsed hours per stage in an open `details`),
 * then the notes. No timeline: an export holds no stage times. The per-stage credits tables of the text
 * are not on the page. `model` is `{sections, hours, ignored, credits, elapsed}`.
 */
function combineHtml({ sections, hours, ignored, credits, elapsed, explanation = '' }) {
  let n = 0;
  const id = () => `chart-${++n}`;
  const C = SERIES_COLOURS;
  const parts = [
    renderTable({
      caption: 'Estimated hours per intent and person',
      head: hours.head,
      rows: [...hours.rows.map((r) => ({ cells: r })), { cells: hours.total, kind: 'total' }],
      numeric: hours.head.map((_, i) => i >= 4),
      rowHeaders: 2,
    }),
    '<h2>Credits</h2>',
  ];
  if (hours.hasClaude) {
    parts.splice(
      1,
      0,
      renderTable({
        caption: 'Usage and estimated cost per intent (team total)',
        head: ['intent', LABELS.kiroCredits, LABELS.claudeTokens, LABELS.claudeDollars, LABELS.totalDollars],
        rows: [
          ...sections.map((s) => ({ cells: [s.intent, s.total[2], s.total[3], s.total[4], s.total[5]] })),
        ],
        numeric: [false, true, true, true, true],
        rowHeaders: 1,
      }),
      ...(hours.costText ? [`<p>${escapeHtml(hours.costText)}</p>`] : []),
      ...hours.usageNotes.map((t) => `<p class="note">${escapeHtml(t)}</p>`),
    );
  }
  const intents = sections.map((s) => s.intent);
  const people = [...new Set(sections.flatMap((s) => s.people))].sort(byText);
  parts.push(
    barChart({
      id: id(),
      title: 'Credits per intent and person',
      categories: intents,
      series: people.map((p, i) => ({
        key: `p${i}`,
        label: p,
        colour: PALETTE[i % PALETTE.length],
        values: intents.map((it) => credits.get(it)?.get(p) ?? null),
      })),
      unit: 'credits',
      decimals: 3,
      missingNote: people.length > 1,
    }),
  );
  if (hours.hasClaude) {
    parts.push(
      barChart({
        id: id(),
        title: 'Claude Code tokens per intent (team total)',
        categories: sections.map((s) => s.intent),
        series: [{ key: 'tokens', label: 'tokens', colour: C.tokens, values: sections.map((s) => s.claudeTokens) }],
        unit: 'tokens',
        decimals: 0,
        missingNote: true,
      }),
    );
  }
  if (hours.data.length > 0) {
    const cats = hours.data.map((r) => `${r.intent} / ${r.person}`);
    parts.push(
      '<h2>Estimated hours</h2>',
      barChart({
        id: id(),
        title: 'Hours per intent and person: actual and the three manual estimates',
        categories: cats,
        series: [
          { key: 'actual', label: LABELS.actual, colour: C.actual, values: hours.data.map((r) => r.actual) },
          { key: 'manual', label: LABELS.manual, colour: C.manual, values: hours.data.map((r) => r.manual) },
          { key: 'adjManual', label: LABELS.adjManual, colour: C.adjManual, values: hours.data.map((r) => r.adjManual) },
          { key: 'cocomo', label: LABELS.cocomo, colour: C.cocomo, values: hours.data.map((r) => r.cocomo) },
        ],
        unit: LABELS.hours,
        missingNote: true,
      }),
      barChart({
        id: id(),
        title: 'Estimated hours saved per intent and person',
        categories: cats,
        series: [
          { key: 'saved', label: LABELS.saved, colour: C.saved, values: hours.data.map((r) => r.saved) },
          { key: 'adjSaved', label: LABELS.adjSaved, colour: C.adjSaved, values: hours.data.map((r) => r.adjSaved) },
        ],
        unit: LABELS.hours,
      }),
    );
  }
  const withElapsed = intents.filter((it) => (elapsed.get(it)?.size ?? 0) > 0);
  if (withElapsed.length > 0) {
    parts.push('<h2>Elapsed hours per stage</h2>');
    for (const it of withElapsed) {
      const stages = [...elapsed.get(it).entries()];
      parts.push(
        [
          '<details open>',
          `<summary>${escapeHtml(it)}</summary>`,
          barChart({
            id: id(),
            title: `Elapsed hours per stage: ${it}`,
            categories: stages.map(([s]) => s),
            series: [{ key: 'elapsed', label: LABELS.elapsed, colour: C.elapsed, values: stages.map(([, h]) => h) }],
            unit: LABELS.hours,
          }),
          '</details>',
        ].join('\n'),
      );
    }
  }
  if (explanation) parts.push(explanation);
  const notes = [];
  if (hours.note) notes.push(hours.note);
  if (ignored.length > 0) {
    notes.push('Ignored (a newer export exists for the same person and intent):', ...ignored.map((i) => `${i.file} (newer: ${i.newer})`));
  }
  return renderPage({
    title: 'Stage credits combined report',
    headline: [hours.headline],
    sections: parts,
    notes,
    css: CHART_CSS,
    script: CHART_SCRIPT,
  });
}

const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Combine action: read export files and print one section per intent. Writes nothing.
 * Exit code 2 when any file was skipped; 1 when no file is named.
 * @param {{startDir:string, files:string[]}} opts
 * @returns {{stdout:string, stderr:string, exitCode:number}}
 */
export function runCombine({ startDir, files, ratesFile, noAdjust = false, html, force: htmlForce = false }) {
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
  const localCost = loaded.money?.creditCost ?? DEFAULT_CREDIT_COST;
  // An export before version 6 has no credit cost: this machine's credit cost stands in for it (R-06).
  const costOf = (e) => (e.format_version >= 6 ? e.credit_cost : localCost);
  const claudeAt = (e, stage) => (e.format_version < 6 ? null : stage === OUTSIDE ? e.outside_claude : (e.stages.find((s) => s.stage === stage)?.claude ?? null));
  const hasClaude = [...byIntent.values()].some((exps) => exps.some((e) => e.format_version >= 6 && (e.outside_claude || e.stages.some((s) => s.claude))));
  const asOfDates = [...new Set([...byIntent.values()].flatMap((exps) => exps.filter((e) => e.format_version >= 6).map((e) => e.prices_as_of)))];
  const usageNotes = [];
  if (asOfDates.length > 1) usageNotes.push(`Note: the exports carry different price table dates (${asOfDates.sort().join(', ')}); each export's own prices were used.`);
  if (hasClaude && [...byIntent.values()].some((exps) => exps.some((e) => e.format_version < 6))) {
    usageNotes.push('Note: exports made before version 6 have no Claude Code figures (n/a); their Kiro credits use the credit cost of this machine.');
  }
  if (hasClaude) {
    let cacheReads = 0;
    for (const exps of byIntent.values()) {
      for (const e of exps) {
        if (e.format_version < 6) continue;
        for (const s of e.stages) cacheReads += s.claude?.cache_read_tokens ?? 0;
        cacheReads += e.outside_claude?.cache_read_tokens ?? 0;
      }
    }
    if (cacheReads > 0) usageNotes.push(`Note: Claude Code tokens leave out ${cacheReads.toLocaleString('en-US')} cache reads (context re-read from the prompt cache); the dollars include them.`);
  }
  let teamPico = 0n;
  let teamPartial = false;
  for (const intent of [...byIntent.keys()].sort(byText)) {
    const exps = byIntent.get(intent).sort((x, y) => byText(x.person, y.person));
    const people = exps.map((e) => e.person);
    const order = [];
    for (const e of exps) for (const s of e.stages) if (!order.includes(s.stage)) order.push(s.stage);
    order.push(OUTSIDE);
    const credits = (e, stage) =>
      stage === OUTSIDE ? e.outside : (e.stages.find((s) => s.stage === stage)?.credits ?? 0);
    const head = ['stage', 'person', hasClaude ? LABELS.kiroCredits : 'credits', ...(hasClaude ? [LABELS.claudeTokens, LABELS.claudeDollars, LABELS.totalDollars] : [])];
    const rows = [];
    let sectionPico = 0n;
    let sectionPartial = false;
    for (const stage of order) {
      for (const e of exps) {
        const cr = credits(e, stage);
        const c = claudeAt(e, stage);
        const rowPico = kiroPico(cr, costOf(e)) + (c ? BigInt(c.pico_dollars) : 0n);
        rows.push([
          stage,
          e.person,
          cr.toFixed(3),
          ...(hasClaude ? [c ? c.tokens.toLocaleString('en-US') : 'n/a', exportDollarsText(c), formatDollars(rowPico) + (exportPartial(c) ? ` ${LABELS.partial}` : '')] : []),
        ]);
        sectionPico += rowPico;
        if (exportPartial(c)) sectionPartial = true;
      }
    }
    let teamTotal = 0;
    let claudePico = 0n;
    let claudeTokens = 0;
    let claudeAny = false;
    for (const e of exps) {
      teamTotal += e.stages.reduce((a, s) => a + s.credits, 0) + e.outside;
      for (const stage of order) {
        const c = claudeAt(e, stage);
        if (c) {
          claudeAny = true;
          claudePico += BigInt(c.pico_dollars);
          claudeTokens += c.tokens;
        }
      }
    }
    const total = ['TEAM TOTAL', '', teamTotal.toFixed(3), ...(hasClaude ? [claudeAny ? claudeTokens.toLocaleString('en-US') : 'n/a', claudeAny ? formatDollars(claudePico) : 'n/a', formatDollars(sectionPico) + (sectionPartial ? ` ${LABELS.partial}` : '')] : [])];
    teamPico += sectionPico;
    if (sectionPartial) teamPartial = true;
    sections.push({ intent, people, head, rows, total, teamTotal: teamTotal.toFixed(3), sectionPico, claudeTokens: claudeAny ? claudeTokens : null, sectionPartial });
  }
  const costText = hasClaude
    ? `Estimated cost: ${formatDollars(teamPico)} dollars (an estimate${teamPartial ? `, ${LABELS.partial}` : ''}; Kiro credits at each export's credit cost plus Claude Code dollars).`
    : null;
  const hours = combineHours(byIntent, loaded.rates, noAdjust);
  hours.costText = costText;
  hours.usageNotes = hasClaude ? [...usageNotes, DOLLAR_NOTE] : [];
  hours.hasClaude = hasClaude;
  // The explanation goes with the hours table, so a run with "not available" has none (FR1.2).
  const explanation =
    hours.data.length === 0
      ? null
      : explainModel({
          kind: 'combine',
          hoursSource: { kind: loaded.kind, builtInHours: loaded.builtInHours },
          adjustments: noAdjust ? 'off' : 'file',
          calibrated: Boolean(loaded.cocomo?.calibration),
          rows: hours.data.map((r) => ({ intent: r.intent, person: r.person, scope: r.scope, level: r.level, cocomo: r.cocomo })),
          rates: loaded.rates,
          stageRows: hours.stageRows,
          claude: hasClaude ? { origin: 'export', asOf: asOfDates.sort().join(', '), source: PRICE_ORIGIN.source, creditCost: localCost, asOfMixed: asOfDates.length > 1 } : null,
        });
  const parts = [sections.map(combineSectionText).join('\n\n'), combineHoursText(hours)];
  const ignoredLines = ignored.map((i) => ({ file: i.file, newer: finalFile(i.lostTo) }));
  if (ignored.length > 0) {
    parts.push(
      ['Ignored (a newer export exists for the same person and intent):']
        .concat(ignoredLines.map((i) => `  ${i.file} (newer: ${i.newer})`))
        .join('\n'),
    );
  }
  const stdout = parts.join('\n\n') + (explanation ? `\n${explainText(explanation)}` : '');
  if (html === undefined) return { stdout, stderr: warnings, exitCode };
  const written = writeHtmlFile(resolve(startDir, html), html, htmlForce, () => {
    // Plain numbers for the charts: credits per intent and person, elapsed hours per stage (summed
    // over the people of an intent; v1 exports have no elapsed hours).
    const credits = new Map();
    const elapsed = new Map();
    for (const [intent, exps] of byIntent) {
      const per = new Map();
      const st = new Map();
      for (const e of exps) {
        per.set(e.person, e.stages.reduce((a, s) => a + s.credits, 0) + e.outside);
        if (e.format_version >= 2) for (const s of e.stages) st.set(s.stage, (st.get(s.stage) ?? 0) + s.elapsed_hours);
      }
      credits.set(intent, per);
      elapsed.set(intent, st);
    }
    return combineHtml({ sections, hours, ignored: ignoredLines, credits, elapsed, explanation: explanation ? explainHtml(explanation) : '' });
  });
  if (written.error) return { stdout, stderr: [warnings, written.error].filter(Boolean).join('\n'), exitCode: 1 };
  return { stdout, stderr: warnings, exitCode };
}

/**
 * Artifacts action: for each stage of the active intent (or the named ones), list what Kiro can read
 * to judge the stage's content (FR4.1 to FR4.4):
 * - `files`: the files in the stage's folders of the intent record;
 * - `changed files`: project files Kiro wrote while the stage ran (from the session records, delegated
 *   agents included), committed or not, with the number of writes;
 * - `commits`: git commits made inside the stage's time windows;
 * - `changes committed later`: for changed files committed after the stage, the first commit after the
 *   stage start that holds each one (read with `git show <hash> -- <file>`);
 * - `not committed`: changed files no commit holds yet (read with `git diff HEAD -- <file>` or the file).
 * Read-only: writes nothing (NFR5). A stage with nothing prints `no readable artifact`; a git or session
 * problem is a warning on stderr, never a failure (FR4.3).
 * @param {{startDir:string, sessionsRoot?:string, intents?:string[]}} opts
 * @returns {{stdout:string, stderr:string, exitCode:number}}
 */
export function runArtifacts({ startDir, sessionsRoot, intents = [] }) {
  const root = findProjectRoot(startDir);
  if (root === null) return fail(`No AI-DLC project found at or above ${startDir}.`);
  const space = readActiveSpace(root);
  const picked = pickIntents(root, space, intents, false);
  if (picked.error) return fail(picked.error);
  const evidence = collectStageEvidence({ root, space, names: picked.names, sessionsRoot });
  return { stdout: formatEvidence(evidence), stderr: [...evidence.warnings].join('\n'), exitCode: 0 };
}

/**
 * The intents a command works on: the named ones (each must exist), every intent with `all`, or the
 * active one when none is named.
 * @returns {{names:string[]}|{error:string}}
 */
function pickIntents(root, space, intents, all) {
  if (all) return { names: listIntents(root, space) };
  if (intents.length === 0) {
    const { intent, file } = readActiveIntent(root, space);
    if (intent === '') return { error: `No active AI-DLC intent found at ${file}.` };
    return { names: [intent] };
  }
  const existing = listIntents(root, space);
  const unknown = intents.filter((n) => !existing.includes(n));
  if (unknown.length > 0) {
    return { error: `Unknown intent: ${unknown.join(', ')}. Intents that exist: ${existing.join(', ')}.` };
  }
  return { names: intents };
}

/**
 * The evidence of `artifacts` as data: per intent, its folder and, per stage, the files, the changed
 * files, the commits, the changes committed later and the changes not committed yet. File names,
 * counts and commit hashes only, never file contents. A stage with no files, commits or changed files
 * has `noArtifact`. With `limits` the intent's complexity level is worked out as well.
 * @returns {{intents:{intent:string,folder:string,scope:string,level:string|null,
 *   stages:{stage:string,files:string[],changed:object[],commits:string[],later:object[],
 *   uncommitted:string[],noArtifact:boolean}[]}[], warnings:Set<string>}}
 */
function collectStageEvidence({ root, space, names, sessionsRoot, limits }) {
  const result = [];
  const warnings = new Set();
  const scopes = readIntentScopes(root, space);
  const git = readGitHistory(root);
  if (git.warning) warnings.add(`Warning: ${git.warning}`);
  let writes = [];
  if (sessionsRoot !== undefined) {
    const sessions = findSessions(sessionsRoot, root);
    if (sessions.length === 0) warnings.add('Warning: no Kiro session found for this project; changed files are not listed.');
    writes = readFileWrites(sessions);
  }
  for (const intent of names) {
    const audit = readAudit(root, space, intent);
    if (audit.files.length === 0) {
      warnings.add(`Warning: intent ${intent} has no audit file and is left out.`);
      continue;
    }
    const intentPath = join(intentsDir(root, space), intent);
    const entry = {
      intent,
      folder: relative(root, intentPath).split(sep).join('/'),
      scope: scopes.get(intent) ?? DEFAULT_SCOPE,
      level: limits ? levelOfIntent(root, space, intent, audit.text, limits) : null,
      stages: [],
    };
    result.push(entry);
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
        for (const h of commitsBetween(git.history, w.start, w.end)) if (!commits.includes(h)) commits.push(h);
      }
      const changed = changedFilesInWindows(writes, windows, root);
      const since = Math.min(...windows.map((w) => w.start));
      const where = git.warning
        ? { later: [], uncommitted: [] }
        : locateChanges(git.history, changed.map((c) => c.path), since, commits);
      entry.stages.push({
        stage,
        files,
        changed,
        commits,
        later: where.later,
        uncommitted: where.uncommitted,
        noArtifact: files.length === 0 && commits.length === 0 && changed.length === 0,
      });
    }
  }
  return { intents: result, warnings };
}

/** The text `artifacts` prints for the evidence from `collectStageEvidence`. */
function formatEvidence(evidence) {
  const out = [];
  for (const entry of evidence.intents) {
    out.push(`Intent: ${entry.intent}`, `Folder: ${entry.folder}`);
    for (const s of entry.stages) {
      out.push('', `Stage: ${s.stage}`);
      if (s.noArtifact) out.push('  no readable artifact');
      if (s.files.length > 0) out.push('  files:', ...s.files.map((f) => `    ${f}`));
      if (s.changed.length > 0) {
        const added = s.changed.reduce((n, c) => n + c.added, 0);
        const removed = s.changed.reduce((n, c) => n + c.removed, 0);
        out.push(
          `  changed files: ${s.changed.length} (+${added} -${removed} lines)`,
          ...s.changed.map((c) => `    ${c.path} (${c.writes} ${c.writes === 1 ? 'write' : 'writes'}, +${c.added} -${c.removed})`),
        );
      }
      if (s.commits.length > 0) out.push('  commits:', ...s.commits.map((h) => `    ${h}`));
      if (s.later.length > 0) {
        out.push('  changes committed later:');
        for (const l of s.later) out.push(`    ${l.hash}`, ...l.files.map((f) => `      ${f}`));
      }
      if (s.uncommitted.length > 0) out.push('  not committed:', ...s.uncommitted.map((f) => `    ${f}`));
    }
    out.push('');
  }
  return out.join('\n').trimEnd();
}

/**
 * Adjust action: work out one multiplier per stage with a command-line assistant and write the
 * adjustments file (FR1 to FR6). The only action that starts a program or sends stage information
 * anywhere (FR4.1). It gathers the evidence of `artifacts`, prints what would be sent and stops
 * (exit code 0, nothing written) unless `yes` is set; with `yes` it asks the assistant, checks the
 * reply, replaces the entries of the stages the reply covers, keeps every other entry and writes the
 * file in one step. A bad rates file, adjustments file or reply stops it with nothing written.
 * @param {{startDir:string, sessionsRoot?:string, intents?:string[], all?:boolean, adjustFile?:string,
 *   ratesFile?:string, assistant?:string, timeout?:number, yes?:boolean}} opts
 * @returns {{stdout:string, stderr:string, exitCode:number}}
 */
export function runAdjust({
  startDir,
  sessionsRoot,
  intents = [],
  all = false,
  adjustFile,
  ratesFile,
  assistant,
  timeout = DEFAULT_TIMEOUT_SECONDS,
  yes = false,
}) {
  const root = findProjectRoot(startDir);
  if (root === null) return fail(`No AI-DLC project found at or above ${startDir}.`);
  const space = readActiveSpace(root);
  const picked = pickIntents(root, space, intents, all);
  if (picked.error) return fail(picked.error);
  if (picked.names.length === 0) return fail(`No AI-DLC intents found in ${intentsDir(root, space)}.`);
  const loaded = loadRates({ projectDir: root, ratesFile });
  if (loaded.error) return fail(loaded.error);

  // The assistant command: the flag first, else the rates file; there is no default (FR3.1).
  let source;
  let command;
  if (assistant !== undefined) {
    command = assistant;
    source = '--assistant';
  } else if (loaded.assistant !== undefined) {
    command = loaded.assistant;
    source = loaded.source === 'built-in' ? 'rates file' : `rates file ${loaded.source}`;
  } else {
    return fail(
      'No assistant command is set. Give one with --assistant <command> (for example --assistant "claude -p"), ' +
        `or add an "assistant" entry to the rates file (${PROJECT_RATES_FILE}).`,
    );
  }
  const split = splitCommand(command);
  if (split.error) return fail(`${split.error} Set it with --assistant <command> or the "assistant" entry of the rates file.`);

  // An existing adjustments file must be valid before anything starts (FR5.3); a file named with
  // --adjust-file that does not exist yet is simply created.
  const target = adjustFile === undefined ? join(root, PROJECT_ADJUST_FILE) : resolve(root, adjustFile);
  const label = adjustFile === undefined ? PROJECT_ADJUST_FILE : adjustFile;
  let existing = null;
  if (adjustFile === undefined || existsSync(target)) {
    const cur = loadAdjustments({ projectDir: root, adjustFile, keepBasis: true });
    if (cur.error) return fail(cur.error);
    existing = cur.adjustments;
  }

  const evidence = collectStageEvidence({ root, space, names: picked.names, sessionsRoot, limits: loaded.limits });
  const warnings = [...evidence.warnings].join('\n');
  const sent = { intents: [] };
  const asked = new Map();
  let skipped = 0;
  let fileCount = 0;
  let changedCount = 0;
  let commitCount = 0;
  const lines = [];
  for (const i of evidence.intents) {
    const stages = [];
    for (const s of i.stages) {
      if (s.noArtifact) {
        skipped++;
        continue;
      }
      stages.push({ ...s, hours: resolveHours(loaded.rates, i.scope, s.stage, i.level).hours });
      fileCount += s.files.length;
      changedCount += s.changed.length;
      commitCount += s.commits.length;
    }
    if (stages.length === 0) continue;
    sent.intents.push({ intent: i.intent, scope: i.scope, level: i.level, stages });
    asked.set(i.intent, stages.map((s) => s.stage));
    lines.push(`  ${i.intent}: ${stages.map((s) => s.stage).join(', ')}`);
  }
  const stageCount = [...asked.values()].reduce((n, s) => n + s.length, 0);
  if (stageCount === 0) {
    return { stdout: '', stderr: [`No stage has a readable artifact; nothing to adjust (${skipped} skipped).`, warnings].filter(Boolean).join('\n'), exitCode: 1 };
  }
  const preview = [
    `Adjust: ${stageCount} stage${stageCount === 1 ? '' : 's'} of ${asked.size} intent${asked.size === 1 ? '' : 's'} ` +
      `(${fileCount} files, ${changedCount} changed files, ${commitCount} commits); ` +
      `${skipped} skipped for no readable artifact.`,
    ...lines,
    `Assistant: ${split.argv.join(' ')} (from ${source})`,
    'Sent to the assistant: stage names, rate-table hours, file names, counts, commit hashes; no file contents.',
  ];
  if (!yes) {
    preview.push('Nothing was sent and no file was written. Run again with --yes to send this to the assistant.');
    return { stdout: preview.join('\n'), stderr: warnings, exitCode: 0 };
  }

  const answer = runAssistant({ command: split.argv, prompt: buildPrompt(sent), timeoutMs: Math.round(timeout * 1000) });
  if (answer.error) return { stdout: preview.join('\n'), stderr: [answer.error, warnings].filter(Boolean).join('\n'), exitCode: 1 };
  const reply = extractReply(answer.output, asked);
  if (reply.error) {
    return { stdout: preview.join('\n'), stderr: [`${reply.error} No file was written.`, warnings].filter(Boolean).join('\n'), exitCode: 1 };
  }
  const written = writeAdjustments(target, serializeAdjustments(mergeAdjustments(existing, reply.entries)));
  if (written.error) return { stdout: preview.join('\n'), stderr: [written.error, warnings].filter(Boolean).join('\n'), exitCode: 1 };

  let adjusted = 0;
  let limited = 0;
  const result = [];
  for (const [intent, stages] of [...reply.entries].sort((a, b) => byText(a[0], b[0]))) {
    for (const [stage, e] of [...stages].sort((a, b) => byText(a[0], b[0]))) {
      adjusted++;
      const clamp = clampMultiplier(e.multiplier);
      if (clamp.clamped) limited++;
      const old = existing?.get(intent)?.get(stage)?.multiplier;
      const shown = clamp.clamped ? `${e.multiplier} (limited to ${clamp.multiplier})` : String(e.multiplier);
      result.push(`  ${intent} ${stage}: ${old === undefined ? 'none' : old} -> ${shown}${e.basis.length > 0 ? `  ${e.basis[0]}` : ''}`);
    }
  }
  const notCovered = stageCount - adjusted;
  const out = [
    ...preview,
    '',
    `Adjustments written to ${relative(root, target).split(sep).join('/') || label}`,
    `Stages adjusted: ${adjusted}; limited to the range: ${limited}; skipped for no readable artifact: ${skipped}` +
      (notCovered > 0 ? `; not covered by the reply: ${notCovered}` : ''),
    ...result,
    '',
    '`report` now shows the adjusted figures (adjusted manual hours, adjusted saved hours); they are an estimate.',
  ];
  return { stdout: out.join('\n'), stderr: warnings, exitCode: 0 };
}

/**
 * Init action: write a rates file that holds the built-in hours table, the complexity limits and the
 * `money` entry, as a starting point to edit. The file is `aidlc/stage-credits-rates.json` in the
 * project, or `ratesFile`. An existing file is kept without `force`. Reads no sessions.
 * @param {{startDir:string, ratesFile?:string, hourlyRate?:number, currency?:string, force?:boolean}} opts
 * @returns {{stdout:string, stderr:string, exitCode:number}}
 */
export function runInit({ startDir, ratesFile, hourlyRate, currency = 'USD', force = false }) {
  const root = findProjectRoot(startDir);
  if (root === null) return fail(`No AI-DLC project found at or above ${startDir}.`);
  const money = { ...(hourlyRate === undefined ? {} : { hourly_rate: hourlyRate }), credit_cost: DEFAULT_CREDIT_COST, currency };
  const content = { ...BUILT_IN_RATES, complexity: { ...DEFAULT_LIMITS }, money };
  const text = `${JSON.stringify(content, null, 2)}\n`;
  const checked = parseRates(text, 'to write');
  if (checked.error) return fail(checked.error);
  const target = ratesFile ? resolve(startDir, ratesFile) : join(root, PROJECT_RATES_FILE);
  const label = ratesFile ?? PROJECT_RATES_FILE;
  try {
    mkdirSync(dirname(target), { recursive: true });
  } catch (err) {
    return fail(`Cannot write ${label}: ${err && err.message ? err.message : err}`);
  }
  const written = writeHtmlFile(target, label, force, () => text);
  if (written.error) return fail(written.error);
  const lines = [`Rates file written to ${label}.`, 'It holds the built-in hours table (scopes: ' + Object.keys(BUILT_IN_RATES).join(', ') + '), the complexity limits and the money entry.'];
  if (hourlyRate === undefined) lines.push('Add "hourly_rate" to the money entry to see the value of the saved hours.');
  lines.push('Edit the hours, then run report to see them in "How the hours are worked out".');
  return { stdout: lines.join('\n'), stderr: '', exitCode: 0 };
}

// Command-line layer: reads the action and options, calls the actions, returns what to print and
// the exit code. `bin/aidlc-stage-credits.mjs` prints it and ends the process (BR6.1, BR6.3).
import { readFileSync } from 'node:fs';
import { runAdjust, runArtifacts, runCalibrate, runCombine, runDashboard, runExport, runInit, runReport } from './actions.mjs';

/** Usage text shown for an unknown action or a bad option. */
export const USAGE = [
  'Usage:',
  '  aidlc-stage-credits [report] [--intent <name>]... [--rates-file <path>] [--adjust-file <path>] [--no-llm-adjust] [--html <file>] [--force]',
  '  aidlc-stage-credits export <file.json|file.csv> [--person <name>] [--force] [--rates-file <path>] [--adjust-file <path>] [--no-llm-adjust]',
  '  aidlc-stage-credits combine <file>... [--rates-file <path>] [--no-llm-adjust] [--html <file>] [--force]',
  '  aidlc-stage-credits dashboard <file.html> [--intent <name>]... [--rates-file <path>] [--adjust-file <path>] [--no-llm-adjust] [--force]',
  '    dashboard writes one offline HTML page with every intent, its progress and its stage figures.',
  '  aidlc-stage-credits artifacts [--intent <name>]...',
  '  aidlc-stage-credits adjust [--intent <name>]... [--all] [--assistant <command>] [--timeout <seconds>] [--yes] [--rates-file <path>] [--adjust-file <path>]',
  '    adjust asks a command-line assistant for one multiplier per stage and writes the adjustments file;',
  '    it is the only command that starts a program, and without --yes it only shows what would be sent.',
  '  aidlc-stage-credits init [--rates-file <path>] [--hourly-rate <number>] [--currency <code>] [--force]',
  '    init writes a rates file with the built-in hours table, the complexity limits and the money entry,',
  '    to edit; it keeps an existing file unless you add --force.',
  '  aidlc-stage-credits calibrate [--rates-file <path>] [--yes]',
  '    calibrate works out one COCOMO factor per scope from the manual hours; it writes cocomo.factors',
  '    into the rates file only with --yes, and without --yes it only shows the factors.',
  '  report, export, dashboard and calibrate keep the Claude Code usage of the project in',
  '  aidlc/stage-credits-claude-history.json, so it survives when Claude Code removes its old session',
  '  files; add --no-history to leave that file out of a run.',
].join('\n');

/** The package version from package.json. */
export function toolVersion() {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  return pkg.version;
}

const usageError = (message) => ({
  stdout: '',
  stderr: message ? `${message}\n${USAGE}` : USAGE,
  exitCode: 1,
});

/**
 * Read `--rates-file <path>` or `--rates-file=<path>` at args[i].
 * @returns {{value:string, next:number}|{error:string}|null} null when args[i] is another argument
 */
function pathOption(name, args, i) {
  const a = args[i];
  if (a === name) {
    if (i + 1 >= args.length || args[i + 1] === '') return { error: `${name} needs a path.` };
    return { value: args[i + 1], next: i + 1 };
  }
  if (a.startsWith(`${name}=`)) {
    const v = a.slice(name.length + 1);
    return v === '' ? { error: `${name} needs a path.` } : { value: v, next: i };
  }
  return null;
}

/**
 * Read `<name> <value>` or `<name>=<value>` at args[i]; `what` names the value in the message.
 * @returns {{value:string, next:number}|{error:string}|null} null when args[i] is another argument
 */
function valueOption(name, what, args, i) {
  const a = args[i];
  if (a === name) {
    if (i + 1 >= args.length || args[i + 1] === '') return { error: `${name} needs ${what}.` };
    return { value: args[i + 1], next: i + 1 };
  }
  if (a.startsWith(`${name}=`)) {
    const v = a.slice(name.length + 1);
    return v === '' ? { error: `${name} needs ${what}.` } : { value: v, next: i };
  }
  return null;
}

const ratesOption = (args, i) => pathOption('--rates-file', args, i);
/** Read `--adjust-file <path>` or `--adjust-file=<path>` at args[i] (FR2.1). */
const adjustOption = (args, i) => pathOption('--adjust-file', args, i);
const NO_ADJUST = '--no-llm-adjust';

/**
 * Run the command line.
 * @param {string[]} argv arguments after the program name
 * @param {{cwd:string, sessionsRoot:string, claudeRoot?:string, now?:number, defaultPerson?:string, toolVersion?:string}} env
 *   `claudeRoot` is the Claude Code projects folder; when it is not given, Claude Code is not read.
 * @returns {{stdout:string, stderr:string, exitCode:number}}
 */
export function main(argv0, env) {
  // --no-history (any position): leave the project's Claude Code history file out of this run.
  const noHistory = argv0.includes('--no-history');
  const argv = argv0.filter((a) => a !== '--no-history');
  const [action = 'report', ...rest] = argv;
  if (action === '--help' || action === '-h') return { stdout: USAGE, stderr: '', exitCode: 0 };
  const common = { startDir: env.cwd, sessionsRoot: env.sessionsRoot, claudeRoot: env.claudeRoot, now: env.now, noHistory };

  if (
    action === 'report' ||
    action === '--intent' ||
    action.startsWith('--intent=') ||
    action === '--rates-file' ||
    action.startsWith('--rates-file=') ||
    action === '--adjust-file' ||
    action.startsWith('--adjust-file=') ||
    action === '--html' ||
    action.startsWith('--html=') ||
    action === NO_ADJUST
  ) {
    // No action word before --intent means report, as with no arguments at all.
    const args = action === 'report' ? rest : [action, ...rest];
    const intents = [];
    let ratesFile;
    let adjustFile;
    let html;
    let force = false;
    let noAdjust = false;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      const rf = ratesOption(args, i);
      const af = adjustOption(args, i);
      const ho = valueOption('--html', 'a file name', args, i);
      if (rf) {
        if (rf.error) return usageError(rf.error);
        ratesFile = rf.value;
        i = rf.next;
      } else if (af) {
        if (af.error) return usageError(af.error);
        adjustFile = af.value;
        i = af.next;
      } else if (ho) {
        if (ho.error) return usageError(ho.error);
        html = ho.value;
        i = ho.next;
      } else if (a === '--force') force = true;
      else if (a === NO_ADJUST) noAdjust = true;
      else if (a === '--intent') {
        if (i + 1 >= args.length) return usageError('--intent needs a name.');
        intents.push(args[++i]);
      } else if (a.startsWith('--intent=')) {
        const v = a.slice('--intent='.length);
        if (v === '') return usageError('--intent needs a name.');
        intents.push(v);
      } else return usageError(`Unexpected argument: ${a}`);
    }
    return runReport({ ...common, intents, ratesFile, adjustFile, noAdjust, html, force });
  }

  if (action === 'export') {
    let person;
    let force = false;
    let ratesFile;
    let adjustFile;
    let noAdjust = false;
    const positional = [];
    for (let i = 0; i < rest.length; i++) {
      const a = rest[i];
      const rf = ratesOption(rest, i);
      const af = adjustOption(rest, i);
      if (rf) {
        if (rf.error) return usageError(rf.error);
        ratesFile = rf.value;
        i = rf.next;
      } else if (af) {
        if (af.error) return usageError(af.error);
        adjustFile = af.value;
        i = af.next;
      } else if (a === NO_ADJUST) noAdjust = true;
      else if (a === '--force') force = true;
      else if (a === '--person') {
        if (i + 1 >= rest.length) return usageError('--person needs a name.');
        person = rest[++i];
      } else if (a.startsWith('--person=')) person = a.slice('--person='.length);
      else if (a.startsWith('--')) return usageError(`Unknown option: ${a}`);
      else positional.push(a);
    }
    if (positional.length !== 1) return usageError('export needs exactly one file name.');
    return runExport({
      ...common,
      file: positional[0],
      person,
      force,
      ratesFile,
      adjustFile,
      noAdjust,
      toolVersion: env.toolVersion ?? toolVersion(),
      defaultPerson: env.defaultPerson,
    });
  }

  if (action === 'dashboard') {
    const intents = [];
    let ratesFile;
    let adjustFile;
    let force = false;
    let noAdjust = false;
    const positional = [];
    for (let i = 0; i < rest.length; i++) {
      const a = rest[i];
      const rf = ratesOption(rest, i);
      const af = adjustOption(rest, i);
      const it = valueOption('--intent', 'a name', rest, i);
      if (rf) {
        if (rf.error) return usageError(rf.error);
        ratesFile = rf.value;
        i = rf.next;
      } else if (af) {
        if (af.error) return usageError(af.error);
        adjustFile = af.value;
        i = af.next;
      } else if (it) {
        if (it.error) return usageError(it.error);
        intents.push(it.value);
        i = it.next;
      } else if (a === '--force') force = true;
      else if (a === NO_ADJUST) noAdjust = true;
      else if (a.startsWith('--')) return usageError(`Unknown option: ${a}`);
      else positional.push(a);
    }
    if (positional.length !== 1) return usageError('dashboard needs exactly one file name.');
    return runDashboard({
      ...common,
      file: positional[0],
      intents,
      ratesFile,
      adjustFile,
      noAdjust,
      force,
      toolVersion: env.toolVersion ?? toolVersion(),
    });
  }

  if (action === 'combine') {
    let ratesFile;
    let noAdjust = false;
    let html;
    let force = false;
    const files = [];
    for (let i = 0; i < rest.length; i++) {
      const rf = ratesOption(rest, i);
      const ho = valueOption('--html', 'a file name', rest, i);
      if (rf) {
        if (rf.error) return usageError(rf.error);
        ratesFile = rf.value;
        i = rf.next;
      } else if (ho) {
        if (ho.error) return usageError(ho.error);
        html = ho.value;
        i = ho.next;
      } else if (rest[i] === '--force') force = true;
      else if (rest[i] === NO_ADJUST) noAdjust = true;
      else if (rest[i].startsWith('--')) return usageError(`Unknown option: ${rest[i]}`);
      else files.push(rest[i]);
    }
    return runCombine({ startDir: env.cwd, files, ratesFile, noAdjust, html, force });
  }

  if (action === 'artifacts') {
    const intents = [];
    for (let i = 0; i < rest.length; i++) {
      const a = rest[i];
      if (a === '--intent') {
        if (i + 1 >= rest.length) return usageError('--intent needs a name.');
        intents.push(rest[++i]);
      } else if (a.startsWith('--intent=')) {
        const v = a.slice('--intent='.length);
        if (v === '') return usageError('--intent needs a name.');
        intents.push(v);
      } else return usageError(`Unexpected argument: ${a}`);
    }
    return runArtifacts({ startDir: env.cwd, sessionsRoot: env.sessionsRoot, intents });
  }

  if (action === 'adjust') {
    const intents = [];
    let all = false;
    let yes = false;
    let ratesFile;
    let adjustFile;
    let assistant;
    let timeout;
    for (let i = 0; i < rest.length; i++) {
      const a = rest[i];
      const rf = ratesOption(rest, i);
      const af = adjustOption(rest, i);
      const as = valueOption('--assistant', 'a command', rest, i);
      const to = valueOption('--timeout', 'a number of seconds', rest, i);
      const it = valueOption('--intent', 'a name', rest, i);
      if (rf) {
        if (rf.error) return usageError(rf.error);
        ratesFile = rf.value;
        i = rf.next;
      } else if (af) {
        if (af.error) return usageError(af.error);
        adjustFile = af.value;
        i = af.next;
      } else if (as) {
        if (as.error) return usageError(as.error);
        assistant = as.value;
        i = as.next;
      } else if (to) {
        if (to.error) return usageError(to.error);
        const n = Number(to.value);
        if (!Number.isFinite(n) || n <= 0) return usageError('--timeout needs a number of seconds above zero.');
        timeout = n;
        i = to.next;
      } else if (it) {
        if (it.error) return usageError(it.error);
        intents.push(it.value);
        i = it.next;
      } else if (a === '--all') all = true;
      else if (a === '--yes') yes = true;
      else return usageError(a.startsWith('--') ? `Unknown option: ${a}` : `Unexpected argument: ${a}`);
    }
    return runAdjust({ ...common, intents, all, yes, ratesFile, adjustFile, assistant, timeout });
  }

  if (action === 'init') {
    let ratesFile;
    let hourlyRate;
    let currency;
    let force = false;
    for (let i = 0; i < rest.length; i++) {
      const rf = ratesOption(rest, i);
      const hr = valueOption('--hourly-rate', 'a number', rest, i);
      const cu = valueOption('--currency', 'a three-letter code', rest, i);
      if (rf) {
        if (rf.error) return usageError(rf.error);
        ratesFile = rf.value;
        i = rf.next;
      } else if (hr) {
        if (hr.error) return usageError(hr.error);
        hourlyRate = Number(hr.value);
        if (!Number.isFinite(hourlyRate) || hourlyRate <= 0) return usageError('--hourly-rate must be a number above zero.');
        i = hr.next;
      } else if (cu) {
        if (cu.error) return usageError(cu.error);
        if (!/^[A-Za-z]{3}$/.test(cu.value)) return usageError('--currency must be a three-letter code such as USD or EUR.');
        currency = cu.value.toUpperCase();
        i = cu.next;
      } else if (rest[i] === '--force') force = true;
      else return usageError(rest[i].startsWith('--') ? `Unknown option: ${rest[i]}` : `Unexpected argument: ${rest[i]}`);
    }
    return runInit({ startDir: env.cwd, ratesFile, hourlyRate, currency, force });
  }
  if (action === 'calibrate') {
    let ratesFile;
    let yes = false;
    for (let i = 0; i < rest.length; i++) {
      const rf = ratesOption(rest, i);
      if (rf) {
        if (rf.error) return usageError(rf.error);
        ratesFile = rf.value;
        i = rf.next;
      } else if (rest[i] === '--yes') yes = true;
      else return usageError(rest[i].startsWith('--') ? `Unknown option: ${rest[i]}` : `Unexpected argument: ${rest[i]}`);
    }
    return runCalibrate({ ...common, ratesFile, yes });
  }

  return usageError(`Unknown action: ${action}`);
}

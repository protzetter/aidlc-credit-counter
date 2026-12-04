// Command-line layer: reads the action and options, calls the actions, returns what to print and
// the exit code. `bin/aidlc-stage-credits.mjs` prints it and ends the process (BR6.1, BR6.3).
import { readFileSync } from 'node:fs';
import { runCombine, runExport, runReport } from './actions.mjs';

/** Usage text shown for an unknown action or a bad option. */
export const USAGE = [
  'Usage:',
  '  aidlc-stage-credits [report] [--intent <name>]... [--rates-file <path>]',
  '  aidlc-stage-credits export <file.json|file.csv> [--person <name>] [--force] [--rates-file <path>]',
  '  aidlc-stage-credits combine <file>... [--rates-file <path>]',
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
function ratesOption(args, i) {
  const a = args[i];
  if (a === '--rates-file') {
    if (i + 1 >= args.length || args[i + 1] === '') return { error: '--rates-file needs a path.' };
    return { value: args[i + 1], next: i + 1 };
  }
  if (a.startsWith('--rates-file=')) {
    const v = a.slice('--rates-file='.length);
    return v === '' ? { error: '--rates-file needs a path.' } : { value: v, next: i };
  }
  return null;
}

/**
 * Run the command line.
 * @param {string[]} argv arguments after the program name
 * @param {{cwd:string, sessionsRoot:string, now?:number, defaultPerson?:string, toolVersion?:string}} env
 * @returns {{stdout:string, stderr:string, exitCode:number}}
 */
export function main(argv, env) {
  const [action = 'report', ...rest] = argv;
  if (action === '--help' || action === '-h') return { stdout: USAGE, stderr: '', exitCode: 0 };
  const common = { startDir: env.cwd, sessionsRoot: env.sessionsRoot, now: env.now };

  if (
    action === 'report' ||
    action === '--intent' ||
    action.startsWith('--intent=') ||
    action === '--rates-file' ||
    action.startsWith('--rates-file=')
  ) {
    // No action word before --intent means report, as with no arguments at all.
    const args = action === 'report' ? rest : [action, ...rest];
    const intents = [];
    let ratesFile;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      const rf = ratesOption(args, i);
      if (rf) {
        if (rf.error) return usageError(rf.error);
        ratesFile = rf.value;
        i = rf.next;
      } else if (a === '--intent') {
        if (i + 1 >= args.length) return usageError('--intent needs a name.');
        intents.push(args[++i]);
      } else if (a.startsWith('--intent=')) {
        const v = a.slice('--intent='.length);
        if (v === '') return usageError('--intent needs a name.');
        intents.push(v);
      } else return usageError(`Unexpected argument: ${a}`);
    }
    return runReport({ ...common, intents, ratesFile });
  }

  if (action === 'export') {
    let person;
    let force = false;
    let ratesFile;
    const positional = [];
    for (let i = 0; i < rest.length; i++) {
      const a = rest[i];
      const rf = ratesOption(rest, i);
      if (rf) {
        if (rf.error) return usageError(rf.error);
        ratesFile = rf.value;
        i = rf.next;
      } else if (a === '--force') force = true;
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
      toolVersion: env.toolVersion ?? toolVersion(),
      defaultPerson: env.defaultPerson,
    });
  }

  if (action === 'combine') {
    let ratesFile;
    const files = [];
    for (let i = 0; i < rest.length; i++) {
      const rf = ratesOption(rest, i);
      if (rf) {
        if (rf.error) return usageError(rf.error);
        ratesFile = rf.value;
        i = rf.next;
      } else if (rest[i].startsWith('--')) return usageError(`Unknown option: ${rest[i]}`);
      else files.push(rest[i]);
    }
    return runCombine({ startDir: env.cwd, files, ratesFile });
  }

  return usageError(`Unknown action: ${action}`);
}

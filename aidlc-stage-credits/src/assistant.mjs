// Reaching the command-line assistant for `adjust`: split its command, build the fixed prompt, start
// the program with the prompt on standard input. The only place in the package that starts a program
// other than `git` (FR4.1). The command line is never given to a shell (NFR6).
import { spawnSync } from 'node:child_process';
import { MULTIPLIER_MAX, MULTIPLIER_MIN } from './adjust.mjs';

/** Seconds the assistant gets to answer when `--timeout` is not given (FR3.2). */
export const DEFAULT_TIMEOUT_SECONDS = 300;

/**
 * The program and its arguments from the person's command (FR3.1): text is split on spaces with no
 * quoting and no shell; a list (from the rates file) is used as it is. An empty command is refused.
 * @param {string|string[]} command
 * @returns {{argv:string[]}|{error:string}}
 */
export function splitCommand(command) {
  const argv = Array.isArray(command) ? command.map(String) : String(command).split(/\s+/).filter((p) => p !== '');
  if (argv.length === 0 || argv[0] === '') return { error: 'The assistant command is empty.' };
  return { argv };
}

const text = (list) => (list.length === 0 ? 'none' : list.join(', '));

/**
 * The fixed prompt (FR3.3): the evidence of `artifacts` (file names, counts, commit hashes, never file
 * contents) with the rate-table hours of each stage, the meaning of the multiplier, the limits and the
 * exact reply format.
 * @param {{intents:{intent:string,scope:string,level:string|null,
 *   stages:{stage:string,hours:number,files:string[],changed:{path:string,writes:number,added:number,removed:number}[],
 *   commits:string[],later:{hash:string,files:string[]}[],uncommitted:string[]}[]}[]}} evidence
 * @returns {string}
 */
export function buildPrompt(evidence) {
  const out = [
    'You judge how large or hard the work of each AI-DLC stage was, compared with the usual manual effort for that stage.',
    'For each stage below you get the rate-table manual hours and a list of what the stage produced (file names, counts and commit hashes only; no file contents).',
    '',
    'Give one multiplier per stage:',
    '- 1.0 means the rate-table hours fit this stage.',
    '- Above 1.0 means the work was larger or harder than the rate-table hours.',
    '- Below 1.0 means the work was smaller or simpler.',
    `- Use values from ${MULTIPLIER_MIN} to ${MULTIPLIER_MAX.toFixed(1)}.`,
    '- Give each stage a basis: a short list of reasons, each one line of plain text.',
    '',
    'Answer with one JSON object and nothing else, in exactly this shape, with only the intents and stages listed below:',
    '{"<intent>": {"<stage>": {"multiplier": 1.0, "basis": ["<short reason>"]}}}',
    '',
    'Evidence:',
  ];
  for (const i of evidence.intents) {
    out.push('', `Intent: ${i.intent} (scope ${i.scope}, complexity ${i.level ?? 'none'})`);
    for (const s of i.stages) {
      out.push('', `  Stage: ${s.stage}`, `    rate-table manual hours: ${s.hours}`, `    files: ${s.files.length}`);
      for (const f of s.files) out.push(`      ${f}`);
      const added = s.changed.reduce((n, c) => n + c.added, 0);
      const removed = s.changed.reduce((n, c) => n + c.removed, 0);
      out.push(`    changed files: ${s.changed.length} (+${added} -${removed} lines)`);
      for (const c of s.changed) out.push(`      ${c.path} (${c.writes} writes, +${c.added} -${c.removed})`);
      out.push(`    commits: ${text(s.commits)}`);
      out.push(`    changes committed later: ${s.later.length === 0 ? 'none' : s.later.map((l) => `${l.hash} (${l.files.join(', ')})`).join('; ')}`);
      out.push(`    not committed: ${text(s.uncommitted)}`);
    }
  }
  return `${out.join('\n')}\n`;
}

/**
 * Start the assistant without a shell, give it the prompt on standard input and read its standard
 * output (FR3.2). A program that is missing, exits with an error or does not answer in time gives an
 * `{error}` that says which.
 * @param {{command:string[], prompt:string, timeoutMs:number}} opts `command` is the argv from `splitCommand`
 * @returns {{output:string}|{error:string}}
 */
export function runAssistant({ command, prompt, timeoutMs }) {
  const [program, ...args] = command;
  const r = spawnSync(program, args, {
    input: prompt,
    encoding: 'utf8',
    shell: false,
    timeout: timeoutMs,
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  if (r.error) {
    if (r.error.code === 'ENOENT') return { error: `Assistant program "${program}" was not found.` };
    if (r.error.code === 'ETIMEDOUT') {
      return { error: `The assistant did not answer within ${Math.round(timeoutMs / 1000)} seconds and was stopped.` };
    }
    return { error: `Cannot run the assistant "${program}": ${r.error.message}` };
  }
  if (r.status !== 0) {
    // Some assistants (Claude Code among them) print their error on standard output, not standard
    // error: take the first line of standard error, else of standard output.
    const firstLine = (s) => String(s ?? '').trim().split('\n')[0];
    const why = firstLine(r.stderr) || firstLine(r.stdout);
    const how = r.status === null ? `was stopped by ${r.signal}` : `exited with code ${r.status}`;
    return { error: `The assistant "${program}" ${how}${why ? `: ${why}` : '. It printed no message; run the same command by hand to see why.'}` };
  }
  return { output: String(r.stdout ?? '') };
}

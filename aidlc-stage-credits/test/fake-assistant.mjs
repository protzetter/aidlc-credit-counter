// A stand-in for a command-line assistant, used by the tests (no LLM, no network).
// Usage: node fake-assistant.mjs <mode> [promptFile]
// It reads the prompt on standard input, writes it to promptFile when given (so a test can see that
// it ran and what it received), and answers as the mode says:
//   json[:<m>]   a reply with multiplier <m> (default 2) for every stage in the prompt
//   prose[:<m>]  the same reply inside a fenced block with prose around it
//   unknown      a reply for a stage that was not asked about
//   empty        no output
//   text         plain text without JSON
//   fail         a message on standard error and exit code 3
//   failout      a message on standard output (as Claude Code does) and exit code 1
//   failsilent   no message at all and exit code 2
//   sleep        wait 30 seconds
//   args         print the arguments after the mode, as JSON
import { writeFileSync } from 'node:fs';

const [mode = 'json', promptFile, ...rest] = process.argv.slice(2);
let prompt = '';
for await (const chunk of process.stdin) prompt += chunk;
if (promptFile && promptFile !== '-') writeFileSync(promptFile, prompt);

function reply(multiplier) {
  const out = {};
  let intent = null;
  for (const line of prompt.split('\n')) {
    const i = /^Intent: (\S+)/.exec(line);
    if (i) {
      intent = i[1];
      out[intent] = {};
    }
    const s = /^ {2}Stage: (\S+)/.exec(line);
    if (s && intent) out[intent][s[1]] = { multiplier, basis: [`fake reason for ${s[1]}`, 'second line'] };
  }
  return out;
}

const [name, arg] = mode.split(':');
const m = arg === undefined ? 2 : Number(arg);
if (name === 'json') process.stdout.write(JSON.stringify(reply(m)));
else if (name === 'prose') process.stdout.write(`Sure, here is my judgement.\n\`\`\`json\n${JSON.stringify(reply(m), null, 2)}\n\`\`\`\nHope it helps.\n`);
else if (name === 'unknown') process.stdout.write(JSON.stringify({ nope: { 'no-stage': { multiplier: 1, basis: [] } } }));
else if (name === 'text') process.stdout.write('I cannot judge this.');
else if (name === 'fail') {
  process.stderr.write('boom from the fake assistant\n');
  process.exit(3);
} else if (name === 'failout') {
  process.stdout.write('Failed to authenticate: session expired\n');
  process.exit(1);
} else if (name === 'failsilent') process.exit(2);
else if (name === 'sleep') await new Promise((r) => setTimeout(r, 30000));
else if (name === 'args') process.stdout.write(JSON.stringify(rest));

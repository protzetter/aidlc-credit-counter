import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPrompt, runAssistant, splitCommand } from '../src/assistant.mjs';
import { BUILT_IN_RATES, loadRates, parseRates } from '../src/rates.mjs';

const FAKE = fileURLToPath(new URL('./fake-assistant.mjs', import.meta.url));
const tmp = () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'asc-ast-')));
  return { dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
};

const EVIDENCE = {
  intents: [
    {
      intent: 'i1',
      scope: 'express',
      level: 'medium',
      stages: [
        {
          stage: 'code-generation',
          hours: 16,
          files: ['construction/code-generation/plan.md'],
          changed: [{ path: 'src/a.mjs', writes: 2, added: 10, removed: 1 }],
          commits: ['abc123'],
          later: [{ hash: 'def456', files: ['src/b.mjs'] }],
          uncommitted: ['src/c.mjs'],
        },
      ],
    },
  ],
};

test('FR3.1: splitCommand splits on spaces without a shell and refuses an empty command', () => {
  assert.deepEqual(splitCommand('kiro-cli chat  --no-interactive').argv, ['kiro-cli', 'chat', '--no-interactive']);
  assert.deepEqual(splitCommand(['/path with space/tool', '-x']).argv, ['/path with space/tool', '-x']);
  assert.match(splitCommand('   ').error, /empty/);
  assert.match(splitCommand([]).error, /empty/);
});

test('FR3.3/FR2.3: the prompt holds the evidence, the rule for 1.0, the limits and the reply format', () => {
  const p = buildPrompt(EVIDENCE);
  assert.match(p, /Intent: i1 \(scope express, complexity medium\)/);
  assert.match(p, /^ {2}Stage: code-generation$/m);
  assert.match(p, /rate-table manual hours: 16/);
  assert.match(p, /construction\/code-generation\/plan\.md/);
  assert.match(p, /src\/a\.mjs \(2 writes, \+10 -1\)/);
  assert.match(p, /abc123/);
  assert.match(p, /1\.0 means the rate-table hours fit/);
  assert.match(p, /Above 1\.0 .*larger or harder/);
  assert.match(p, /Below 1\.0 .*smaller or simpler/);
  assert.match(p, /0\.25 to 4\.0/);
  assert.match(p, /\{"<intent>": \{"<stage>": \{"multiplier": 1\.0, "basis": \["<short reason>"\]\}\}\}/);
});

test('FR3.2: runAssistant sends the prompt on standard input and returns the reply', () => {
  const t = tmp();
  try {
    const seen = join(t.dir, 'prompt.txt');
    const r = runAssistant({ command: [process.execPath, FAKE, 'json:3', seen], prompt: buildPrompt(EVIDENCE), timeoutMs: 20000 });
    assert.equal(readFileSync(seen, 'utf8'), buildPrompt(EVIDENCE));
    assert.equal(JSON.parse(r.output).i1['code-generation'].multiplier, 3);
  } finally {
    t.cleanup();
  }
});

test('FR3.2: a missing program, a failing exit and a time-out each give a message', () => {
  assert.match(runAssistant({ command: ['no-such-program-xyz'], prompt: 'p', timeoutMs: 5000 }).error, /"no-such-program-xyz" was not found/);
  const failed = runAssistant({ command: [process.execPath, FAKE, 'fail'], prompt: 'p', timeoutMs: 20000 });
  assert.match(failed.error, /exited with code 3: boom from the fake assistant/);
  // The error may arrive on standard output (Claude Code does this), or not at all.
  const onStdout = runAssistant({ command: [process.execPath, FAKE, 'failout'], prompt: 'p', timeoutMs: 20000 });
  assert.match(onStdout.error, /exited with code 1: Failed to authenticate: session expired/);
  const silent = runAssistant({ command: [process.execPath, FAKE, 'failsilent'], prompt: 'p', timeoutMs: 20000 });
  assert.match(silent.error, /exited with code 2\. It printed no message; run the same command by hand/);
  const slow = runAssistant({ command: [process.execPath, FAKE, 'sleep'], prompt: 'p', timeoutMs: 500 });
  assert.match(slow.error, /did not answer within \d+ seconds? and was stopped/);
});

test('NFR6: the command is never given to a shell (a semicolon is a plain argument)', () => {
  const t = tmp();
  try {
    const marker = join(t.dir, 'injected');
    const r = runAssistant({ command: [process.execPath, FAKE, 'args', '-', ';', 'touch', marker], prompt: 'p', timeoutMs: 20000 });
    assert.deepEqual(JSON.parse(r.output), [';', 'touch', marker]);
    assert.equal(existsSync(marker), false);
  } finally {
    t.cleanup();
  }
});

test('FR3.1: the rates file may hold an assistant as text or a list, and a bad value is refused', () => {
  assert.equal(parseRates('{"assistant":"kiro-cli chat"}', 'r.json').assistant, 'kiro-cli chat');
  assert.deepEqual(parseRates('{"assistant":["/a b/tool","-x"]}', 'r.json').assistant, ['/a b/tool', '-x']);
  assert.equal(parseRates('{}', 'r.json').assistant, undefined);
  for (const bad of ['""', '[]', '[1]', '{"a":1}', '5']) {
    assert.match(parseRates(`{"assistant":${bad}}`, 'r.json').error, /^Rates file r\.json: assistant must be/);
  }
  const t = tmp();
  try {
    writeFileSync(join(t.dir, 'r.json'), '{"assistant":"x y"}');
    assert.equal(loadRates({ projectDir: t.dir, ratesFile: 'r.json' }).assistant, 'x y');
    assert.equal(loadRates({ projectDir: t.dir }).assistant, undefined);
    // A file holding only the assistant keeps the built-in rates; one with scopes replaces them.
    assert.equal(loadRates({ projectDir: t.dir, ratesFile: 'r.json' }).rates, BUILT_IN_RATES);
    writeFileSync(join(t.dir, 'r2.json'), '{"assistant":"x","default":{"default":3}}');
    assert.deepEqual(Object.keys(loadRates({ projectDir: t.dir, ratesFile: 'r2.json' }).rates), ['default']);
  } finally {
    t.cleanup();
  }
});

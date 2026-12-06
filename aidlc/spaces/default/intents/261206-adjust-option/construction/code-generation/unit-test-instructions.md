# Unit Test Instructions

## Framework and setup

Node's built-in test runner (`node:test`), Node 22 or later, no dependencies and no configuration file. Nothing to install.

## Runnable before the first test

The existing suite runs with this command, from the project root; run it first to confirm it is green before any change:

```
node --test "aidlc-stage-credits/test/*.test.mjs"
```

## Commands scoped to this work

New and changed test files (run each after its layer is implemented):

```
node --test aidlc-stage-credits/test/assistant.test.mjs
node --test aidlc-stage-credits/test/adjust.test.mjs
node --test aidlc-stage-credits/test/artifacts.test.mjs
node --test aidlc-stage-credits/test/actions.test.mjs
node --test aidlc-stage-credits/test/hours.test.mjs
node --test aidlc-stage-credits/test/cli.test.mjs
```

The full suite command above is the final check and also confirms the unchanged files stay green.

## Test scope (Minimal strategy)

One or more tests per requirement group and a happy-path test per component, about 16 new tests: assistant command splitting and refusal, prompt content, running the assistant (reply, standard input, missing program, failing exit, time-out, no shell), the `assistant` entry of the rates file, reply reading (plain, fenced, wrapped) and its refusals, merging and byte-stable writing, the `adjust` command (with `--yes`, without it, `--intent`, `--all`, unknown intent, skipped stages, no assistant, flag over rates file, invalid existing file, bad reply, hand-written entries kept), the other commands starting no program, `artifacts` output unchanged, option parsing and `USAGE`, and the version bump.

Tests deliberately replaced by this work: the package version asserted in `cli.test.mjs` (1.6.0) and any assertion that matches the exact `USAGE` text.

## Coverage target

The Testing Contract sets no line-coverage floor for the express scope. Every requirement FR1 to FR7 has at least one test that fails when it is broken.

## Mocking and test data

No real LLM and no network: the assistant is `test/fake-assistant.mjs`, a small Node program that reads the prompt on standard input, can write a marker file to show it ran, and answers with JSON, prose around JSON, nothing, a failing exit or a long sleep, as its first argument says. It is started with `node <path>/fake-assistant.mjs <mode>`. Rates files, `intents.json`, adjustments files, audit text and session records are small inline fixtures written to a temporary folder inside the test run (removed after), as the existing tests do. The existing `test/fixtures/real-sample` stays unchanged.

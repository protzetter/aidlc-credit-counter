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
node --test aidlc-stage-credits/test/html.test.mjs
node --test aidlc-stage-credits/test/hours.test.mjs
node --test aidlc-stage-credits/test/actions.test.mjs
node --test aidlc-stage-credits/test/cli.test.mjs
```

The full suite command above is the final check and also confirms the unchanged files stay green.

## Test scope (Minimal strategy)

At least one test per requirement group and a happy-path test per component, about 14 new tests: escaping and the page shell (no script, no outside resource, no date, `lang`, caption, `scope`), the report model against the unchanged text (one intent and several, byte-identical), the report page (every cell, `n/a`, level, footnote, headline), the combine page (v5, mixed and v1 inputs, the team total, notes, escaped names), the write rules (written beside the text, refused without `--force`, replaced with it, nothing written on error, missing folder, byte-identical on repeat), option parsing (`--html <file>`, `--html=<file>`, missing value, `USAGE`), and the version bump.

Tests deliberately replaced by this work: the package version asserted in `cli.test.mjs` (1.8.0) and any assertion that matches the exact `USAGE` text.

## Coverage target

The Testing Contract sets no line-coverage floor for the express scope. Every requirement FR1 to FR6 has at least one test that fails when it is broken.

## Mocking and test data

No mocks. Audit text, session records, rates files and export files are small inline fixtures written to a temporary folder inside the test run (removed after), as the existing tests do. The existing `test/fixtures/real-sample` stays unchanged. The "byte-identical" checks compare the output with the output captured for the same fixture before the change (the Step 2 baseline) or with a fixed expected string.

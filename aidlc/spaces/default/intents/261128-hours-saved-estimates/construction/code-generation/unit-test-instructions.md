# Unit Test Instructions

## Framework and setup

Node's built-in test runner (`node:test`), Node 22 or later, no dependencies and no configuration file. Nothing to install.

## Runnable before the first test

The existing suite (56 tests) runs with this command, from the project root; run it first to confirm it is green before any change:

```
node --test "aidlc-stage-credits/test/*.test.mjs"
```

## Commands scoped to this work

New and changed test files (run each after its layer is implemented):

```
node --test aidlc-stage-credits/test/rates.test.mjs
node --test aidlc-stage-credits/test/intents.test.mjs
node --test aidlc-stage-credits/test/exportfile.test.mjs
node --test aidlc-stage-credits/test/actions.test.mjs
node --test aidlc-stage-credits/test/cli.test.mjs
```

The full suite command above is the final check and also confirms the unchanged files (`lib.test.mjs` and the others) stay green.

## Test scope (Minimal strategy)

One test per requirement group, a happy-path test per component, about 15 new tests: rates defaults, loading, resolution, intent scope, hours calculation, report headline, export v2 (JSON and CSV), combine (v2, v1 and mixed), `--rates-file`, version.

Tests deliberately replaced by this work: the `format_version: 2` "newer" case (moves to 3), the hard-coded package version in `cli.test.mjs`, the exact table layout in `intents.test.mjs`, and the exact key-order and CSV-row assertions in `exportfile.test.mjs` and `actions.test.mjs`.

## Coverage target

The Testing Contract sets no line-coverage floor for the express scope. Every requirement FR1 to FR6 has at least one test that fails when it is broken.

## Mocking and test data

No mocks. Rates files, `intents.json`, audit text and session records are small inline fixtures written to a temporary folder inside the test run (removed after), as the existing tests do. The existing `test/fixtures/real-sample` stays unchanged and is used to check that credit figures are identical to the current release (NFR1).

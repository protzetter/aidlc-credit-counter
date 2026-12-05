# Unit Test Instructions

## Framework and setup

Node's built-in test runner (`node:test`), Node 22 or later, no dependencies and no configuration file. Nothing to install.

## Runnable before the first test

The existing suite (68 tests) runs with this command, from the project root; run it first to confirm it is green before any change:

```
node --test "aidlc-stage-credits/test/*.test.mjs"
```

## Commands scoped to this work

New and changed test files (run each after its layer is implemented):

```
node --test aidlc-stage-credits/test/complexity.test.mjs
node --test aidlc-stage-credits/test/hours.test.mjs
node --test aidlc-stage-credits/test/exportfile.test.mjs
node --test aidlc-stage-credits/test/actions.test.mjs
node --test aidlc-stage-credits/test/cli.test.mjs
```

The full suite command above is the final check and also confirms the unchanged files stay green.

## Test scope (Minimal strategy)

One test per requirement group and a happy-path test per component, about 14 new tests: complexity points and levels, no complexity cases, built-in level tables, level resolution and the fallback chain, rates file `levels` and `complexity` limits and their refusals, report level and headline, export v3 (JSON and CSV), v1 and v2 still read, version 4 refused, combine (v3, v1 and v2, mixed), version bump.

Tests deliberately replaced by this work: the "newer than this tool reads" case in `hours.test.mjs` (moves to version 4), the hard-coded package version in `cli.test.mjs` (1.4.0), the exact table layout in `hours.test.mjs`, and the exact key-order and CSV-row assertions in `exportfile.test.mjs` and `hours.test.mjs`.

## Coverage target

The Testing Contract sets no line-coverage floor for the express scope. Every requirement FR1 to FR6 has at least one test that fails when it is broken.

## Mocking and test data

No mocks. Rates files, `intents.json`, `traceability.json`, audit text and session records are small inline fixtures written to a temporary folder inside the test run (removed after), as the existing tests do. The existing `test/fixtures/real-sample` stays unchanged and checks that credit figures equal 1.3.0's (NFR1).

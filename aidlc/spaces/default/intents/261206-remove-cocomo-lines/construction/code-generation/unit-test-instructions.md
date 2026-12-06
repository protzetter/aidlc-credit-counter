# Unit Test Instructions

## Framework and setup

Node's built-in test runner (`node:test`), Node 22 or later, no dependencies and no configuration file. Nothing to install.

## Runnable before the first test

The existing suite runs with this command, from the project root; run it first to confirm it is green before any change:

```
node --test "aidlc-stage-credits/test/*.test.mjs"
```

## Commands scoped to this work

The tests this work changes or adds (run each after the code is changed):

```
node --test aidlc-stage-credits/test/hours.test.mjs
node --test aidlc-stage-credits/test/actions.test.mjs
node --test aidlc-stage-credits/test/cli.test.mjs
```

The full suite command above is the final check and also finds any other test that depended on the count line or the removed fields.

## Test scope (Minimal strategy, bugfix floor)

One test per requirement. The targeted regression for this fix is a test that runs `report`, `export` and `combine` for one intent and for several, and checks that no printed line matches `^\s*(\S+: )?cocomo h:`, while the `cocomo h` column, `n/a`, the subtotal and the total print the same figures as before. The existing assertions that matched the count line or read `cocomoCount` and `stageCount` are rewritten to check the same figure from the column, the subtotal row or the total `cocomo` sum; none is removed without a replacement. The existing suite stays green.

## Coverage target

The Testing Contract sets no line-coverage floor for the bugfix scope. Every requirement FR1 to FR3 and NFR1 to NFR4 has at least one test or checked file that fails when it is broken.

## Mocking and test data

No mocks. The tests use the existing small inline fixtures (audit text, session records with file-write calls, rates files and export files in temporary folders removed after the run).

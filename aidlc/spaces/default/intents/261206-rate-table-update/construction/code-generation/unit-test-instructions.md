# Unit Test Instructions

## Framework and setup

Node's built-in test runner (`node:test`), Node 22 or later, no dependencies and no configuration file. Nothing to install.

## Runnable before the first test

The existing suite runs with this command, from the project root; run it first to confirm it is green before any change:

```
node --test "aidlc-stage-credits/test/*.test.mjs"
```

## Commands scoped to this work

The tests this work changes or adds (run each after the table is changed):

```
node --test aidlc-stage-credits/test/hours.test.mjs
node --test aidlc-stage-credits/test/actions.test.mjs
node --test aidlc-stage-credits/test/figures.test.mjs
node --test aidlc-stage-credits/test/cli.test.mjs
```

The full suite command above is the final check and also finds any other test that depended on an old built-in hour; each such failure is read and its expected figure updated to the new value.

## Test scope (Minimal strategy, bugfix floor)

One test per requirement. The targeted regression for this fix is a test that pins the eight new built-in values (`code-generation` 89.6, 44.8, 89.6, 134.4 and `deployment-execution` 11.2, 5.6, 11.2, 22.4 for `express`, `poc`, `refactor`, `default`), checks that the other 31 stages in each scope and the four scope defaults (3, 1.5, 3, 6) keep their old values, and checks one small value (44.8) and one large value (179.2) for `express` `code-generation`. A second check says a complexity level still follows point counts, not hours. The existing suite stays green; the only edits to existing tests are expected figures that depended on the old hours.

## Coverage target

The Testing Contract sets no line-coverage floor for the bugfix scope. Every requirement FR1 to FR3 and NFR1 to NFR4 has at least one test or checked file that fails when it is broken.

## Mocking and test data

No mocks. The tests read `BUILT_IN_RATES` and `resolveHours` directly, and the existing small inline fixtures (temporary folders removed after the run) stay as they are.

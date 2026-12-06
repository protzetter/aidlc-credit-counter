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
node --test aidlc-stage-credits/test/cocomo.test.mjs
node --test aidlc-stage-credits/test/hours.test.mjs
node --test aidlc-stage-credits/test/exportfile.test.mjs
node --test aidlc-stage-credits/test/actions.test.mjs
node --test aidlc-stage-credits/test/artifacts.test.mjs
node --test aidlc-stage-credits/test/cli.test.mjs
```

The full suite command above is the final check and also confirms the unchanged files stay green.

## Test scope (Minimal strategy)

At least one test per requirement group and a happy-path test per component, about 18 new tests: the model (nominal pins, the 10 KLOC worked example, overrides, defaults, no value for zero lines, every refusal case), the rates file (a block read, a bad block refused with the file named, defaults, replacement by the project file and by `--rates-file`, a `cocomo`-only file keeping the built-in hours), the size (lines summed per stage, excluded folders, tests and docs counted, no sessions), the report (figure, `n/a`, subtotal, count line, existing figures unchanged, identical across runs), export v5 (JSON and CSV round trip, v1 to v4 still read, version 6 refused, bad values refused, hours only), combine (v5, v1 to v4, mixed, `--rates-file` not changing it), and the version bump.

Tests deliberately replaced by this work: the "newer than this tool reads" case and the key-order and CSV header assertions in `exportfile.test.mjs` and `hours.test.mjs` (moves to version 6 and the v5 columns), the exact report layout assertions in `hours.test.mjs` and `actions.test.mjs` (the new column and count line), and the package version asserted in `cli.test.mjs` (1.7.0).

## Coverage target

The Testing Contract sets no line-coverage floor for the express scope. Every requirement FR1 to FR7 has at least one test that fails when it is broken.

## Mocking and test data

No mocks. Rates files, `intents.json`, audit text, export files and session records (including file-write tool calls with known line counts) are small inline fixtures written to a temporary folder inside the test run (removed after), as the existing tests do. The COCOMO worked example uses fixed numbers (10 KLOC, all nominal, about 5,622 hours) compared with a small tolerance. The existing `test/fixtures/real-sample` stays unchanged.

## Added for the intent-level figure (plan Steps 17 to 19)

The figure is computed once per intent and split by share of lines (FR2.3, FR2.4). The same scoped commands apply. Tests that expect a per-stage run (`cocomo.test.mjs`, `hours.test.mjs`, `actions.test.mjs`, `exportfile.test.mjs`) are updated for it; new ones check that the shares add up to the intent figure, that one eligible stage gets the whole figure, that two stages of 3,000 and 1,000 lines split 3 to 1 from `cocomoHours(4000)`, that this is larger than the two separate runs at nominal ratings, that a stage without lines has no share, that intents are computed separately, and that a `--rates-file` override changes the intent figure.

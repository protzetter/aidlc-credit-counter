# Unit Test Instructions: explain the manual hours and the COCOMO hours

## Framework

`node:test` with `node:assert/strict`, as in the rest of the package. Node 22 or later, no dependencies and no configuration file.

## How to run this work's tests

Run from the workspace root.

- The new tests:
  ```
  node --test aidlc-stage-credits/test/explain.test.mjs
  ```
- The tests this change touches (explanation, rates source, report and combine output, pages, export, version):
  ```
  node --test aidlc-stage-credits/test/explain.test.mjs aidlc-stage-credits/test/hours.test.mjs aidlc-stage-credits/test/actions.test.mjs aidlc-stage-credits/test/html.test.mjs aidlc-stage-credits/test/cli.test.mjs aidlc-stage-credits/test/cocomo.test.mjs aidlc-stage-credits/test/complexity.test.mjs aidlc-stage-credits/test/exportfile.test.mjs
  ```

The runner is ready before the first test step: the existing suite runs with `node --test`.

## Expected coverage

No coverage floor applies (express scope, Minimal strategy). The obligations are:
- one test per requirement, FR1 to FR6 and NFR1, NFR2 and NFR5, each in `explain.test.mjs` or the touched test files;
- a happy-path test for the new `explain.mjs` component;
- the existing suite stays green.

## Mocking and test data

- `explain.mjs` is pure: its tests build the model from plain objects. They need no files and no fake data.
- The report, combine and export tests use the existing fixture helpers in `actions.test.mjs` and `html.test.mjs` (temporary project folders, audit text and Kiro session files, removed after each test).
- A rates file with only `cocomo`, a rates file with limits and non-nominal ratings, and an adjustments file are written into the temporary project by each test.
- No test reads the real project's records, and none uses the clock.

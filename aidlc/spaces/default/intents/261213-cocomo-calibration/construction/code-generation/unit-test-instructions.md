# Unit Test Instructions: calibrate the COCOMO estimate

## Framework

`node:test` with `node:assert/strict`, as in the rest of the package. Node 22 or later, no dependencies and no configuration file.

## How to run this work's tests

Run from the workspace root.

- The new tests:
  ```
  node --test aidlc-stage-credits/test/calibrate.test.mjs
  ```
- The tests this change touches (settings, line count, hours, calibrate, explanation, CLI, export):
  ```
  node --test aidlc-stage-credits/test/calibrate.test.mjs aidlc-stage-credits/test/cocomo.test.mjs aidlc-stage-credits/test/explain.test.mjs aidlc-stage-credits/test/hours.test.mjs aidlc-stage-credits/test/actions.test.mjs aidlc-stage-credits/test/cli.test.mjs aidlc-stage-credits/test/exportfile.test.mjs aidlc-stage-credits/test/html.test.mjs
  ```

The runner is ready before the first test step: the existing suite runs with `node --test`.

## Expected coverage

No coverage floor applies (express scope, Minimal strategy). The obligations are:
- one test per requirement, FR1 to FR5, NFR1, NFR2 and NFR5;
- a happy-path test for `calibrate` and for the net line count;
- the existing suite stays green.

## Mocking and test data

- The settings and line-count functions are pure: their tests use plain objects and lists of writes.
- `calibrate` and the report tests use the existing fixture helpers (temporary project folders with audit text, requirements traceability, Kiro session files with file writes, and rates files), removed after each test.
- The write-failure test uses a rates path inside a missing folder or a read-only temporary folder.
- No test reads or writes the real project's files, and none uses the clock.

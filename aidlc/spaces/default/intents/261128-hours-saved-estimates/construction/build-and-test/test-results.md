# Test Results

## Build

`npm pack ./aidlc-stage-credits --dry-run`: success. `aidlc-stage-credits@1.3.0`, 11 files, package size 18.8 kB. No tarball was left behind.

## Tests

Command (project root, the stage-level command from `unit-test-instructions.md`): `node --test "aidlc-stage-credits/test/*.test.mjs"`

| Total | Passed | Failed | Skipped |
|---|---|---|---|
| 68 | 68 | 0 | 0 |

56 existing tests and 12 new ones (`test/hours.test.mjs`). Exit code 0.

## Coverage

No coverage tool is configured and the Testing Contract sets no line-coverage floor for the express scope. No figure is reported.

## Live check on this project

`node aidlc-stage-credits/bin/aidlc-stage-credits.mjs report` ran on the real audit trail and sessions: exit 0, 4 intents, headline first line, credits unchanged from before (the total 521.996 includes the current intent's work so far).

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1 | Testing Contract (express, minimal) | existing suite stays green | 56 of 56 existing tests pass | the run above | build-and-test | Met |
| T2 | Testing Contract (express, minimal) | one test per requirement group | FR1 to FR6 and NFR1 to NFR3 each have a test | `cross-unit-traceability.md` | build-and-test | Met |
| T3 | NFR1 | credit figures identical to the previous release | `real-sample` fixture figures unchanged; test passes | `test/hours.test.mjs`, `test/exportfile.test.mjs` | build-and-test | Met |
| T4 | NFR2 | byte-identical output on repeat runs | test passes | `test/hours.test.mjs` | build-and-test | Met |
| T5 | NFR4 | no dependencies, Node 22 or later | `package.json` has none | `npm pack --dry-run` | build-and-test | Met |
| T6 | Testing Contract CI obligation | n/a | the plan runs no CI Pipeline for this scope | `aidlc-state.md` | n/a | N/A |

## Findings to review at the gate (not failures of a defined target)

1. **Skipped stages count as saved hours.** The live report shows manual hours and saved hours for stages the audit marks `STAGE_SKIPPED`, for example `deployment-pipeline` and `observability-setup` in intent `261128-multi-intent-credits` (about 6.7 hours counted, with 0.000 credits). Requirements FR3.2 did not say what a skipped stage counts for, so this follows the text but overstates the headline.
2. **A stage still in progress counts its full manual hours.** In this intent `build-and-test` shows 6.00 manual hours and 0.00 actual hours (6.00 saved) because its window has just opened.
3. **Actual hours are wall-clock.** The current intent's `code-generation` shows 22.02 actual hours because the window stayed open overnight (requirements assumption A3). Hours saved is negative for that stage (-6.02).

Nothing was changed to address these; they need the person's decision.

# Test Results

## Build

`npm pack ./aidlc-stage-credits --dry-run`: success. `aidlc-stage-credits@1.4.0`, 12 files, package size 21.9 kB. No tarball was left behind.

## Tests

Command (project root, the stage-level command from `unit-test-instructions.md`): `node --test "aidlc-stage-credits/test/*.test.mjs"`

| Total | Passed | Failed | Skipped |
|---|---|---|---|
| 79 | 79 | 0 | 0 |

68 existing tests (10 updated for the deliberate changes) and 11 new ones (3 in `test/complexity.test.mjs`, 8 in `test/hours.test.mjs` and `test/exportfile.test.mjs`). Exit code 0.

## Coverage

No coverage tool is configured and the Testing Contract sets no line-coverage floor for the express scope. No figure is reported.

## Live check on this project

`node aidlc-stage-credits/bin/aidlc-stage-credits.mjs report` ran on the real audit trail and sessions: exit 0, 5 intents, headline first, each intent shows its level next to its name: `261122-stage-credit-counter (small)`, `261122-credit-counter-industria (medium)`, `261128-multi-intent-credits (small)`, `261128-hours-saved-estimates (medium)`, `261204-complexity-estimate (medium)`. The report's total credits are 579.940 and rise as this intent keeps running; credit columns follow the same attribution as 1.3.0.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1 | Testing Contract (express, minimal) | existing suite stays green | all 68 existing tests pass (10 updated for deliberate changes) | the run above | build-and-test | Met |
| T2 | Testing Contract (express, minimal) | one test per requirement group | FR1 to FR6 and NFR1 to NFR5 each have a test | `cross-unit-traceability.md`, `aidlc engine sensor-traceability` pass | build-and-test | Met |
| T3 | NFR1 | an intent with no complexity, v1 and v2 files, and credits give 1.3.0 figures | `figures.test.mjs` and the `no complexity` tests pass | `test/figures.test.mjs`, `test/hours.test.mjs` | build-and-test | Met |
| T4 | NFR2 | byte-identical output on repeat runs | test passes | `test/hours.test.mjs` | build-and-test | Met |
| T5 | NFR4 | no dependencies, Node 22 or later | `package.json` has none | `npm pack --dry-run` | build-and-test | Met |
| T6 | NFR5 | an export holds a level name and no paths or requirement text | the field scan test passes with the v3 field | `test/exportfile.test.mjs` | build-and-test | Met |
| T7 | Testing Contract CI obligation | n/a | the plan runs no CI Pipeline for this scope | `aidlc-state.md` | n/a | N/A |

## Findings to review at the gate (not failures of a defined target)

1. **Complexity is measured at report time.** An intent still in progress has fewer stages than it will end with, so its level can rise as it runs. The current intent shows `(medium)` now (4 stages plus 32 requirement IDs) and will still be medium when it ends (about 7 stages plus 32 IDs).
2. **The levels barely separate the existing intents.** Requirement IDs dominate the points (most intents have 20 to 40), so most land in `small` or `medium` and none in `large`. The limits 20 and 45 are proposals (assumption A2) and are changed in the rates file under `complexity`.
3. **The earlier findings still hold.** Skipped stages, a stage still in progress and wall-clock windows (for example `deployment-execution` of `261128-hours-saved-estimates` at 123.96 actual hours) still affect the hours saved. They were reported in the previous intent and are not changed here.

Nothing was changed to address these; they need the person's decision.

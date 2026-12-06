# Test Results

## Build

`npm pack ./aidlc-stage-credits --dry-run`: success. `aidlc-stage-credits@1.7.2`, 16 files, package size 45.3 kB. No tarball was left behind.

## Tests

Command (project root, the stage-level command from `unit-test-instructions.md`): `node --test "aidlc-stage-credits/test/*.test.mjs"`

| Total | Passed | Failed | Skipped |
|---|---|---|---|
| 170 | 170 | 0 | 0 |

169 existing tests and 1 new one (the regression that runs `report`, `export` and `combine` for one intent and for two and checks that no `cocomo h:` line is printed while the column, `n/a`, the subtotal, the total and the team total keep their figures). The assertions that matched the count line or the removed fields were rewritten to check the same figures on the rows; the version assertion expects 1.7.2. Exit code 0. Node v22.22.3.

## Coverage

No coverage tool is configured and the Testing Contract sets no line-coverage floor for the bugfix scope. No figure is reported.

## Live check on this project

- `report` (all intents): exit 0; the output holds no `cocomo h:` line (0 matches); the `cocomo h` column, the subtotal rows and the TOTAL row (4261.05 for the whole run) are printed as before.
- `export` to a scratch JSON file: exit 0; its screen output holds no `cocomo h:` line (0 matches); the file is format 5 and still carries `cocomo_hours` per stage. The scratch file was removed.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1 | Testing Contract (bugfix, minimal) | existing suite stays green | all 169 earlier tests pass (count-line assertions rewritten, version assertion updated) | the run above | build-and-test | Met |
| T2 | Testing Contract (bugfix floor) | a targeted regression for the fix | the new test fails if a count line is printed again by any of the three commands | `test/actions.test.mjs` | build-and-test | Met |
| T3 | FR1.1 to FR1.3 | no `cocomo h:` line in report, export or combine | 0 matches in the live check; the regression test passes | live check, `test/actions.test.mjs` | build-and-test | Met |
| T4 | FR2.1, FR2.2 | column, subtotal, total, `n/a`, `cocomo_hours` unchanged | the rewritten assertions check the same figures; the live export still holds `cocomo_hours` | `test/actions.test.mjs`, `test/hours.test.mjs`, live check | build-and-test | Met |
| T5 | NFR4 | no dependencies, Node 22+ | none | `npm pack --dry-run` | build-and-test | Met |
| T6 | Testing Contract CI obligation | n/a | the plan runs no CI Pipeline | `aidlc-state.md` | n/a | N/A |

## Findings to review at the gate (not failures of a defined target)

1. **The export screen no longer shows the `cocomo h` figure.** The count line was the only place it appeared on that screen; the file still carries it as `cocomo_hours` (the accepted finding R-01 of the requirements review).
2. **Nothing on screen says how many stages a `cocomo h` figure covers.** It is the sum over the stages that wrote lines; a stage with none shows `n/a` (R-02).
3. **Two stale test comments remain.** The architecture reviewer's first pass named two comments in `hours.test.mjs` and `actions.test.mjs` that still mention a count line; its second pass raised nothing. They do not affect any result.
4. **The root `README.md` also holds your own earlier uncommitted paragraph** about Kiro CLI as the `adjust` assistant; it is not part of this work.

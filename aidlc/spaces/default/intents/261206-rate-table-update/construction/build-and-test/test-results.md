# Test Results

## Build

`npm pack ./aidlc-stage-credits --dry-run`: success. `aidlc-stage-credits@1.7.1`, 16 files, package size 45.6 kB. No tarball was left behind.

## Tests

Command (project root, the stage-level command from `unit-test-instructions.md`): `node --test "aidlc-stage-credits/test/*.test.mjs"`

| Total | Passed | Failed | Skipped |
|---|---|---|---|
| 169 | 169 | 0 | 0 |

167 existing tests and 2 new ones (the regression that pins the eight values and the unchanged stages and scope defaults, and the check that a complexity level follows point counts, not hours). Two existing pins and the version assertion were updated for the deliberate change. Exit code 0. Node v22.22.3.

## Coverage

No coverage tool is configured and the Testing Contract sets no line-coverage floor for the bugfix scope. No figure is reported.

## Live check

A direct read of the built-in table through `resolveHours` and `BUILT_IN_RATES` gives:

| Scope | `code-generation` medium | small | large | `deployment-execution` |
|---|---|---|---|---|
| express | 89.6 | 44.8 | 179.2 | 11.2 |
| poc | 44.8 | 22.4 | 89.6 | 5.6 |
| refactor | 89.6 | 44.8 | 179.2 | 11.2 |
| default | 134.4 | 67.2 | 268.8 | 22.4 |

A `report` on this project still uses the project rates file `aidlc/stage-credits-rates.json` (the same eight values), so its figures do not show the built-in change; the table above is the check of the built-in values.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1 | Testing Contract (bugfix, minimal) | existing suite stays green | all 167 earlier tests pass (two pins and the version assertion updated) | the run above | build-and-test | Met |
| T2 | Testing Contract (bugfix floor) | a targeted regression for the fix | the new test pins the eight values and fails if one is wrong | `test/hours.test.mjs` | build-and-test | Met |
| T3 | FR1.1, FR1.2 | the eight new built-in values | as given | live check above | build-and-test | Met |
| T4 | FR1.3 | the other 31 stages and the four scope defaults unchanged | the new test compares them with their old values | `test/hours.test.mjs` | build-and-test | Met |
| T5 | FR2.1 | small and large stay half and double | 44.8 and 179.2 for express `code-generation` | live check, `test/hours.test.mjs` | build-and-test | Met |
| T6 | NFR4 | no dependencies, Node 22+ | none | `npm pack --dry-run` | build-and-test | Met |
| T7 | Testing Contract CI obligation | n/a | the plan runs no CI Pipeline | `aidlc-state.md` | n/a | N/A |

## Findings to review at the gate (not failures of a defined target)

1. **Reports shift once released.** Every default manual-hours figure for `code-generation` and `deployment-execution` in the four scopes grows 5.6 times, for all intents and for `combine` of old exports, wherever no rates file is in use. Saved-hours figures follow. This is the requested change.
2. **No effect in this project.** The project rates file replaces the built-ins here, so nothing in this project's reports changes until that file is removed.
3. **The regression test holds a second copy of the unchanged values.** A later change to another stage's hours must update the test as well (the reviewer's R-02).
4. **A patch version (1.7.1) for a visible change of figures** was an assumption (A2) the person approved.

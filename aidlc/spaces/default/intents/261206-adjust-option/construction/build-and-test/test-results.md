# Test Results

## Build

`npm pack ./aidlc-stage-credits --dry-run`: success. `aidlc-stage-credits@1.6.0`, 15 files, package size 39.4 kB. No tarball was left behind.

## Tests

Command (project root, the stage-level command from `unit-test-instructions.md`): `node --test "aidlc-stage-credits/test/*.test.mjs"`

| Total | Passed | Failed | Skipped |
|---|---|---|---|
| 138 | 138 | 0 | 0 |

113 existing tests and 25 new ones (6 in `assistant.test.mjs`, 6 in `adjust.test.mjs`, 12 in `actions.test.mjs`, 1 in `cli.test.mjs`), plus one extended test in `assistant.test.mjs` for the rates-file rule. Exit code 0. Node v22.22.3.

## Coverage

No coverage tool is configured and the Testing Contract sets no line-coverage floor for the express scope. No figure is reported.

## Live check on this project

`node aidlc-stage-credits/bin/aidlc-stage-credits.mjs adjust --assistant 'kiro-cli chat'` (without `--yes`): exit 0. It listed 1 intent and 3 stages (9 files, 14 changed files, 0 commits), 4 stages skipped for no readable artifact, named the command and where it came from, said what would be sent (stage names, rate-table hours, file names, counts, commit hashes; no file contents), and said nothing was sent and no file was written.

Not done: a run with `--yes` against a real assistant. It would send this project's stage names and file lists to the assistant and rewrite `aidlc/stage-credits-adjustments.json`, and that is for the person to decide.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1 | Testing Contract (express, minimal) | existing suite stays green | all 113 existing tests pass (the version and usage assertions were updated for the deliberate changes) | the run above | build-and-test | Met |
| T2 | Testing Contract (express, minimal) | one test per requirement | FR1 to FR7 and NFR1 to NFR6 each have a test or a file that meets them | `cross-unit-traceability.md`, `aidlc engine sensor-traceability` pass | build-and-test | Met |
| T3 | NFR1 | other commands unchanged | an exact-text test for `artifacts`, and the earlier report, export and combine tests pass | `test/actions.test.mjs`, `test/artifacts.test.mjs` | build-and-test | Met |
| T4 | NFR2 | same input gives identical file bytes | test passes | `test/adjust.test.mjs` | build-and-test | Met |
| T5 | NFR4 | no dependencies, Node 22 or later | `package.json` has none | `npm pack --dry-run` | build-and-test | Met |
| T6 | NFR5 | only `adjust` starts a program or sends anything; only with `--yes` | tests pass; the live check without `--yes` started nothing | `test/actions.test.mjs`, live check | build-and-test | Met |
| T7 | NFR6 | the command is never given to a shell | a command holding `;` is passed as a plain argument | `test/assistant.test.mjs` | build-and-test | Met |
| T8 | Testing Contract CI obligation | n/a | the plan runs no CI Pipeline | `aidlc-state.md` | n/a | N/A |

## Findings to review at the gate (not failures of a defined target)

1. **Never tried against a real assistant.** Every test uses the fake. How `kiro-cli`, `claude` or another program reads a prompt on standard input and answers on standard output depends on the program: some need a flag for a non-interactive, print-only answer. The reply must also hold the JSON of FR3.4. The first real run is the person's.
2. **What is sent is a little less than the requirements said.** The requirements allowed commit subjects; the evidence holds commit hashes, file names, counts and the rate-table hours, and no file contents. A judgement from names and counts alone may be rough.
3. **Rates file rule added after the build.** A rates file with only `assistant` keeps the built-in rates, so setting the command there does not zero manual hours. The plan did not name this; it is covered by a test and the README.
4. **The working tree holds other uncommitted work** (`src/changes.mjs` and edits that predate this intent). The 138 tests ran on the tree as it is.

Nothing was changed to address findings 1 and 2; they need the person's decision.

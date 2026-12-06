# Test Results

## Build

`npm pack ./aidlc-stage-credits --dry-run`: success. `aidlc-stage-credits@1.7.0`, 16 files, package size 45.5 kB. No tarball was left behind.

## Tests

Command (project root, the stage-level command from `unit-test-instructions.md`): `node --test "aidlc-stage-credits/test/*.test.mjs"`

| Total | Passed | Failed | Skipped |
|---|---|---|---|
| 167 | 167 | 0 | 0 |

138 existing tests and 29 new ones: 25 for the first build (the model, the size, the rates file, the report, export v5 and combine) and 4 for the intent-level figure added after the first build (plan Steps 17 to 19: the 3,000 and 1,000 line split, shares adding up to the intent figure, one eligible stage, a stage without lines, intents computed separately).

## Coverage

No coverage tool is configured and the Testing Contract sets no line-coverage floor for the express scope. No figure is reported.

## Live check on this project

- `node aidlc-stage-credits/bin/aidlc-stage-credits.mjs report`: exit 0. The new `cocomo h` column sits after `adj manual h`; stages with no lines show `n/a`; the count line is printed per intent; the headline and every older figure are the same as before.
- `export` to a scratch JSON file: exit 0, `format_version` 5, each stage entry holds `stage`, `credits`, `elapsed_hours`, `multiplier` and `cocomo_hours` (the stage's share of the intent figure, or null) and no line counts, paths or file names. For this intent the two stages with lines hold 523.81 h and 60.44 h, which add up to the intent figure 584.24 h. The scratch file was removed.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1 | Testing Contract (express, minimal) | existing suite stays green | all 138 earlier tests pass (layout, export version and package version assertions updated as the plan allows) | the run above | build-and-test | Met |
| T2 | Testing Contract (express, minimal) | one test per requirement | FR1 to FR7 and NFR1 to NFR6 each have a test or a file that meets them | `cross-unit-traceability.md`, `aidlc engine sensor-traceability` pass | build-and-test | Met |
| T3 | NFR1 | existing figures and headline unchanged | a test compares them with and without writes; live report shows the same figures | `test/actions.test.mjs`, live check | build-and-test | Met |
| T4 | NFR2 | byte-identical output on repeat runs | tests pass | `test/cocomo.test.mjs`, `test/hours.test.mjs` | build-and-test | Met |
| T5 | NFR4 | no dependencies, Node 22+ | `package.json` has none | `npm pack --dry-run` | build-and-test | Met |
| T6 | NFR5 | an export holds hours only | tests pass and the live export has only `cocomo_hours` added | `test/exportfile.test.mjs`, live check | build-and-test | Met |
| T7 | NFR6 | nominal values and the worked example pinned | scale factors sum 18.97, B 1.0997, multipliers 1.00 at nominal, 10 KLOC about 36.99 PM and 5,622 h | `test/cocomo.test.mjs` | build-and-test | Met |
| T8 | Testing Contract CI obligation | n/a | the plan runs no CI Pipeline | `aidlc-state.md` | n/a | N/A |

## Findings to review at the gate (not failures of a defined target)

1. **The value tables are not checked against the model manual.** Only the nominal values and one worked example are pinned. A wrong number at another rating (for example a multiplier at `very_high`) would pass every test. Appendix A of the requirements and the package README list them for checking.
2. **`cocomo h` is far above `manual h` on this project, even computed once per intent.** For this intent the figure is 584.24 h against the rate table's tens of hours; the earlier intents show 316 h to 1,156 h. The size counts every line written in a stage window (tests, documentation and whole-file rewrites included), a stage window that stays open for days also counts unrelated writes, and COCOMO II models a whole project's effort. Computing once per intent (the change you asked for) removes the per-stage penalty of the scale exponent but not these causes. The figures are as the requirements define them; no constant was changed.
3. **Stages that are not code stages get a share.** Because any stage with counted lines is eligible (Q1 A), `deployment-execution` and `build-and-test` get part of the intent figure when files were written in their window (60.44 h for this intent's `deployment-execution`, written before the change was requested).
4. **An unfinished intent changes as it runs.** Every stage's share moves whenever any stage of the intent writes more lines (assumption A8).
5. **The working tree holds other uncommitted work** (the `assistant.mjs` error-message fix and the root `README.md` `adjust` section). The 167 tests ran on the tree as it is.

Nothing was changed to address these; they need the person's decision.

# Code Summary: content-adjusted manual hours

## Files created

- `aidlc-stage-credits/src/adjust.mjs`: pure adjustment logic (`parseAdjustments`, `clampMultiplier`, `applyAdjustments`, limits 0.25 to 4.0, default file name).
- `aidlc-stage-credits/test/adjust.test.mjs`: adjustment logic tests.
- `aidlc-stage-credits/test/artifacts.test.mjs`: adjustments-file loading, stage folders, commit windows, the `artifacts` action, the no-dependency check.

## Files modified

- `src/project.mjs`: `loadAdjustments`, `stageArtifactFiles`, `commitsInWindow` (git through `execFileSync` with fixed arguments).
- `src/intents.mjs`: `adj manual h` and `adj saved h` columns, the `*` clamp marker and footnote, the adjusted part of the headline.
- `src/exportfile.mjs`: export format v4 with a per-stage `multiplier` (JSON and a 12th CSV column); reads v1 to v4.
- `src/actions.mjs`: `adjustFile` and `noAdjust` in report, export and combine; adjusted figures in combine's hours block; new `runArtifacts`; adjusted figures on the export `Hours (estimate)` line.
- `src/cli.mjs`: `--adjust-file`, `--no-llm-adjust`, the `artifacts` action, `USAGE`.
- `test/actions.test.mjs`, `test/cli.test.mjs`, `test/exportfile.test.mjs`, `test/hours.test.mjs`: new tests, plus expected table lines updated for the new columns.
- `package.json`: version 1.5.0.
- `SKILL.md`: how Kiro writes the adjustments file when the person asks, and the new options (FR4.5).
- `README.md` (package): the new commands, the adjustments file, export v4, `--no-llm-adjust`.

Not changed by this work: `src/rates.mjs`, `src/complexity.mjs` and `src/lib.mjs`. The uncommitted changes in `rates.mjs`, `complexity.mjs` and `complexity.test.mjs` come from the earlier, uncommitted complexity-estimate work (version 1.4.0); the last commit is v1.3.0.

## Key decisions

- The tool never calls an LLM. Kiro writes `aidlc/stage-credits-adjustments.json` through the skill; the tool reads it, clamps each multiplier and applies it to the rate-table figure (Q1, Q2).
- Adjusted figures sit beside the rate-table figures everywhere (report table and headline, export screen line, export v4 file, combine), from the first version (FR7.1).
- Export v4 adds only one number per stage. `basis`, paths and commit hashes never reach an export (NFR1).
- `artifacts` gives Kiro the same sources the tool counts: the stage's record folder (both phase and per-unit shapes) and the commits whose time falls inside the window (Q3).

## Tests

- Baseline before the change: the 79 existing tests passed.
- After the change: `node --test "aidlc-stage-credits/test/*.test.mjs"` runs 105 tests, 105 pass, 0 fail (26 new).
- Real-data check on this project: `report --intent 261205-content-adjusted-hours` prints the two new columns and the adjusted headline (equal to the rate-table figures, since no adjustments file exists yet); `artifacts` lists each stage's files and says `no readable artifact` for the three bootstrap stages.
- Tests written but not executed: none. No CI was run in this stage (Build and Test and the repository's `.github/workflows/test.yml` cover that).

## Deviations from the plan

- The folder form of the full-suite command in `unit-test-instructions.md` (`node --test aidlc-stage-credits/test/`) fails on Node 22.22.3: Node treats the folder as a module ("Cannot find module"). The suite was run with `node --test "aidlc-stage-credits/test/*.test.mjs"` instead. The per-file commands for Steps 3 to 13 work as written. The approved test instructions were not edited.
- FR5.3: the export screen output shows the adjusted figures on its `Hours (estimate)` line, not as table columns, as recorded under the plan's Assumptions.

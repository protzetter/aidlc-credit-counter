# Code Generation Plan: content-adjusted manual hours

## Summary

- Builds: per-stage multipliers read from an adjustments file, applied to the rate-table hours (clamped 0.25 to 4.0), shown beside them in report, export and combine; export v4; a read-only `artifacts` action; a `--no-llm-adjust` switch
- Touches: `aidlc-stage-credits/src/` (new `adjust.mjs`; `project.mjs`, `intents.mjs`, `lib.mjs`, `exportfile.mjs`, `actions.mjs`, `cli.mjs`), `aidlc-stage-credits/test/` (new `adjust.test.mjs`, `artifacts.test.mjs`; updates to existing tests), `SKILL.md`, `README.md`, `package.json` version
- Tests: about 14 new unit tests (one or more per requirement), existing 79 kept green with expected lines updated for the new columns

Zero-Unit work (express scope). Requirements: `aidlc/spaces/default/intents/261205-content-adjusted-hours/inception/requirements-analysis/requirements.md`. Code facts: `aidlc/spaces/default/codekb/aidlc-credit-counter/`. Methodology: test-after (Testing Contract, org default).

## Blast radius

- `rates.mjs`, `complexity.mjs`: unchanged (FR1.1).
- `intents.mjs` `computeHours` keeps its rows and adds fields; `formatWithHours` gains two columns and a footnote: medium impact (exact-line tests in `hours.test.mjs`, `intents.test.mjs`, `actions.test.mjs`).
- `exportfile.mjs` moves to v4: medium impact (`exportfile.test.mjs`, `actions.test.mjs`).
- `cli.mjs` new options and action: low impact (`cli.test.mjs` matches `USAGE`).
- `project.mjs` new readers only: low impact.

## Steps

- [x] **Step 1. Test runner check.** Run `node --test aidlc-stage-credits/test/` on the unchanged tree and record the baseline (79 tests expected to pass) in `code-summary.md`. Traces: NFR3.

- [x] **Step 2. Adjustment logic, pure (new `src/adjust.mjs`).** Export `ADJUST_FORMAT_VERSION = 1`, `MULTIPLIER_MIN = 0.25`, `MULTIPLIER_MAX = 4`, `PROJECT_ADJUST_FILE = 'aidlc/stage-credits-adjustments.json'`.
  - `parseAdjustments(text, label)` returns `{adjustments}` (a Map of intent to Map of stage to `{multiplier}`) or `{error}`. It refuses invalid JSON, a `format_version` other than 1, an `intents` value that is not an object, and an entry whose `multiplier` is not a positive finite number. Each error names the file, intent and stage. `basis` is accepted (an array of strings) and dropped; other unknown keys are refused. Traces: FR2.2, FR2.5.
  - `clampMultiplier(m)` returns `{multiplier, clamped}` within 0.25 to 4.0. Traces: FR3.1.
  - `applyAdjustments(hours, adjustments)` adds `multiplier`, `clamped`, `adjManual = manual * multiplier` and `adjSaved = adjManual - actual` to every hours row (multiplier 1 when there is no entry, or when `adjustments` is null), adds `adjManual`, `adjSaved` and `clampedCount` to the total, and returns `warnings` for entries whose intent or stage has no row. Traces: FR1.2, FR2.3, FR2.4, FR2.6, FR3.2, FR7.1.

- [x] **Step 3. Tests for Step 2 (new `test/adjust.test.mjs`).** Covers: a valid file is parsed and `basis` is dropped (FR2.2); a non-number multiplier errors, naming the intent and stage (FR2.5); boundaries 0.25, 4.0, 0.1 and 5 (FR3.1); no entry keeps the rate-table figure (FR2.3, FR1.2); adjusted manual and saved hours computed (FR2.4); an unknown stage gives a warning (FR2.6). Run the Step 3 command in `unit-test-instructions.md`.

- [x] **Step 4. Data access (`src/project.mjs`).**
  - `loadAdjustments({projectDir, adjustFile})` reads `--adjust-file` when given, else `aidlc/stage-credits-adjustments.json` when it exists, else returns `{adjustments: null}`; it returns `{error}` for an unreadable or invalid file. Traces: FR2.1, FR2.5.
  - `stageArtifactFiles(intentDirPath, stage)` lists, sorted, the regular files under `<intent>/<phase>/<stage>/` and `<intent>/construction/<unit>/<stage>/`, relative to the intent folder (recursive, skipping `.aidlc-*` folders). Traces: FR4.2(a).
  - `commitsInWindow(projectDir, start, end)` runs `git log --format=%H %ct` with `execFileSync` and fixed arguments (no shell), and returns the hashes whose commit time `t` satisfies `start <= t < end`. It returns `{commits: [], warning}` when git fails or the folder is not a repository. Traces: FR4.2(b), FR4.3.

- [x] **Step 5. Tests for Step 4 (new `test/artifacts.test.mjs`, data-access part).** Temp folders and a temp git repository with commits at fixed times (`GIT_COMMITTER_DATE`). Covers: the default file is found and `--adjust-file` replaces it (FR2.1); files listed from both folder shapes (FR4.2); only commits inside the window are listed (FR4.2); a folder without git gives an empty list and a warning (FR4.3). Run the Step 5 command.

- [x] **Step 6. Business logic and output (`src/intents.mjs`, `src/lib.mjs`).**
  - `formatWithHours` adds the columns `adj manual h` and `adj saved h` after `saved h` on stage rows, subtotals and `TOTAL`, puts a `*` after the adjusted figure of a clamped row, and adds a footnote line `* multiplier limited to the 0.25 to 4.0 range.` under the table when any row was clamped. Traces: FR5.1, FR3.2.
  - `hoursHeadline` keeps its sentence and appends `Adjusted: <h> h saved (manual <h> h).`. Traces: FR5.2.
  - The export screen text (`reportText` in `actions.mjs`, built with `lib.mjs`) adds the adjusted manual and saved hours to its `Hours (estimate)` line. Traces: FR5.3 (see Assumptions).

- [x] **Step 7. Tests for Step 6.** Update the exact expected lines in `test/hours.test.mjs`, `test/intents.test.mjs` and `test/actions.test.mjs` for the new columns, with no other expected value changed (NFR3, FR1.1). Add tests: the columns with a 1.5 multiplier (FR5.1); a clamped row has the `*` and the footnote (FR3.2); the headline carries both figures (FR5.2, FR7.1). Run the Step 7 command.

- [x] **Step 8. Export v4 (`src/exportfile.mjs`).** `FORMAT_VERSION = 4`; each stage gets `multiplier` (finite, 0.25 to 4.0) in JSON. Add `CSV_COLUMNS_V3` (today's 11 columns); `CSV_COLUMNS` gains a final `multiplier` column (12; the `outside` row leaves it empty). `parseExport` reads v1 to v4, sets multiplier 1 for v1 to v3, and refuses a version above 4 or a bad v4 multiplier. No paths, hashes, `basis` or text are added. Traces: FR6.1, FR6.4, NFR1.

- [x] **Step 9. Tests for Step 8 (`test/exportfile.test.mjs`).** Covers: JSON and CSV v4 round trip with the multiplier (FR6.1); a v3 file reads with multiplier 1 (NFR3); version 5 and multiplier 9 are refused (FR6.4); a v4 export built from an adjustments file whose `basis` holds paths contains none of them in JSON or CSV (NFR1). Run the Step 9 command.

- [x] **Step 10. Actions (`src/actions.mjs`).**
  - `runReport`, `runExport` and `runCombine` take `adjustFile` and `noAdjust`. When `noAdjust` is set, the file is not read and the multiplier is 1 everywhere (FR3.3). Otherwise `loadAdjustments`; an error returns exit 1 (FR2.5); warnings go to stderr (FR2.6). `applyAdjustments` runs after `computeHours` (FR1.1, FR1.2).
  - `runExport` writes each stage's clamped multiplier into the v4 export (FR6.1).
  - `combineHours` multiplies the recomputed rate-table hours by each export stage's multiplier and adds `adj manual h` and `adj saved h` to the hours block per person and intent and to `TEAM TOTAL`. With `noAdjust` it uses 1 (FR6.2, FR6.3).
  - New `runArtifacts({startDir, intents?})`: the active intent by default, else the named ones. Per stage window it prints the stage, the files from `stageArtifactFiles` and the commits from `commitsInWindow`, or `no readable artifact`; it writes nothing (FR4.1 to FR4.4, NFR5).

- [x] **Step 11. Tests for Step 10 (`test/actions.test.mjs`, `test/artifacts.test.mjs`).** Covers: report with an adjustments file shows the adjusted columns (FR5.1); `noAdjust` with an invalid file succeeds and does not mention it (FR3.3); an invalid file exits 1 (FR2.5); combine of a v4 and a v3 export shows adjusted figures, multiplier 1 for v3 (FR6.2); combine with `noAdjust` (FR6.3); `artifacts` lists files and commits, and `no readable artifact` for an empty stage (FR4.1, FR4.3); `artifacts` writes no file (NFR5). Run the Step 11 command.

- [x] **Step 12. CLI (`src/cli.mjs`).** Add a shared `adjustOption` (`--adjust-file <path>` and `--adjust-file=<path>`) and `--no-llm-adjust` to the report, export and combine loops, the same way as `--rates-file`, and a new `artifacts [--intent <name>]...` branch. Update `USAGE`. Traces: FR2.1, FR3.3, FR4.1.

- [x] **Step 13. Tests for Step 12 (`test/cli.test.mjs`).** Covers: `--no-llm-adjust` and `--adjust-file` reach each action; `--adjust-file` without a path is a usage error; `artifacts` is routed; `USAGE` lists the new options. Run the Step 13 command.

- [x] **Step 14. Dependency and network check.** Confirm `package.json` has no `dependencies` or `devDependencies`, and that `src/` and `bin/` contain no `fetch(` and no `http`, with a test in `test/artifacts.test.mjs` that reads those folders (NFR2). Bump `package.json` `version` to `1.5.0` (export `tool_version`; `cli.test.mjs` reads it). Run the full suite once: `node --test aidlc-stage-credits/test/` (NFR3, NFR4).

- [x] **Step 15. Skill and documentation.** Changing these files of yours is needed by the requirements: `SKILL.md` (FR4.5) and `README.md` (the documented commands).
  - `SKILL.md`: how Kiro produces the adjustments file only when the person asks (run `artifacts`, read each listed file and `git show <hash>`, judge one multiplier per stage anchored to the rate-table figure, write `aidlc/stage-credits-adjustments.json`, never change an existing entry without asking), and the new options.
  - `aidlc-stage-credits/README.md`: the commands, the adjustments file format, export v4, `--no-llm-adjust`.
  - Write `code-summary.md` and `traceability.json` in this stage's record folder.

## Assumptions

- FR5.3 asks for the two extra columns in the export screen output. That output has no hours columns today: it prints a credits-only table and one `Hours (estimate)` line. Step 6 puts the adjusted figures on that line instead of adding a table. The person can ask for columns at the gate.
- The adjusted headline wording (`Adjusted: <h> h saved (manual <h> h).`) and the footnote wording are mine. Requirements left them to this stage.
- The data-model element `multiplier` (per export stage, and the CSV column) is asked for by FR6.1. The adjustments-file fields `format_version`, `intents`, `multiplier` and `basis` are asked for by FR2.2. No element is added beyond those.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:cff7d75ead70300a3346098ff62caa3129571437ff17d6c28091c2ae9e854e86",
  "contract_sha256": "sha256:8dc162b647d4a0393008077356256bc796702bc876b60dcef87cbd9e02362c9f"
}
```

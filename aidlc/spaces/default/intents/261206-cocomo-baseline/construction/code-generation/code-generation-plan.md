# Code Generation Plan: COCOMO II baseline (`cocomo h`)

## Summary

- Builds: a pure `cocomo.mjs` module (COCOMO II effort in hours from lines of code), an optional `cocomo` block in the rates file, a `cocomo h` column in `report`, a per-stage `cocomo_hours` field in the export (format v5) and its use in `combine`
- Touches: `aidlc-stage-credits/src/` (new `cocomo.mjs`; `rates.mjs`, `changes.mjs`, `intents.mjs`, `exportfile.mjs`, `actions.mjs`, `cli.mjs`), `test/` (new `cocomo.test.mjs`; updates to `hours.test.mjs`, `exportfile.test.mjs`, `actions.test.mjs`, `cli.test.mjs`, `artifacts.test.mjs`), `package.json`, `README.md`, `SKILL.md`, the root `README.md`
- Tests: about 18 new unit tests, at least one per requirement group, plus updates to the tests that match the exact report layout and the export version; the existing tests stay green

## Assumptions

- No data-model elements beyond the requirements. The v5 export adds one per-stage field, `cocomo_hours` (a number, or null), asked for by FR5.1, and one CSV column. The rates file adds one optional reserved top-level key, `cocomo`, asked for by FR3.1.
- The published value tables are written into `cocomo.mjs` as the requirements list them in Appendix A; they are pinned by tests (NFR6) and listed in the package README for checking.

## Steps

Zero-Unit express work: one implementation iteration; code goes to `aidlc-stage-credits/`. Methodology: test-after (implement a layer, then write and run its tests). Test runner: `node --test` (existing), commands scoped in `unit-test-instructions.md`. The working tree holds uncommitted work from earlier intents (`assistant.mjs` fix and its tests); build on it as it is.

- [x] Step 1 (Skeleton): add `aidlc-stage-credits/src/cocomo.mjs` (empty exports); no new dependencies. Traces: NFR4.
- [x] Step 2 (Runner): run the existing suite green before any change and record the exact scoped commands. Traces: NFR1, NFR3.
- [x] Step 3 (Model, implement): in `cocomo.mjs`, `RATINGS` (the six names), `SCALE_FACTORS` and `EFFORT_MULTIPLIERS` (the published tables of Appendix A, `null` where the model gives no value), `DEFAULT_COCOMO` (A 2.94, hours per person-month 152, every entry `nominal`), `parseCocomo(obj, label)` (returns `{settings}` with the ratings resolved to numbers and the unset fields defaulted, or an `{error}` that names the file and the field; refuses an unknown key, an unknown factor or multiplier name, an unknown rating, a rating with no published value, a non-object `scale` or `multipliers`, and a non-numeric, zero or negative `a` or `hours_per_person_month`), and `cocomoHours(lines, settings)` (`PM = A x KLOC^B x product of the multipliers`, `B = 0.91 + 0.01 x sum of the scale factors`, times hours per person-month; no value for zero or no lines). No file access. Traces: FR1.1 to FR1.4, FR3.2, FR3.3, FR3.5.
- [x] Step 4 (Model, tests): the five nominal scale factors sum to 18.97 and give `B` 1.0997; every multiplier is 1.00 at nominal; 10 KLOC all nominal gives about 36.99 person-months and about 5,622 hours; an override of `a`, of one scale factor, of one multiplier and of `hours_per_person_month` changes the result as the formula says; unset fields default; zero and no lines give no value; each refusal case in FR3.5 gives a message naming the file and the field (including `RELY` with `extra_high`); the same input gives the same output twice. Traces: FR1.1 to FR1.4, FR3.2, FR3.3, FR3.5, NFR2, NFR6.
- [x] Step 5 (Rates file, implement): in `rates.mjs`, `parseRates` treats `cocomo` as a reserved key (as `complexity` and `assistant`), calls `parseCocomo`, and returns the settings; `loadRates` returns `cocomo` (the file's, else the defaults) for the project file and for `--rates-file`, each replacing the other and the built-ins; a file that holds only `cocomo` (and the other reserved keys), with no scopes, keeps the built-in hours rates as a file with only `assistant` does today. Traces: FR3.1, FR3.3, FR3.4, FR3.5.
- [x] Step 6 (Rates file, tests): a file with a `cocomo` block is read and a bad block is refused with the file named and exit 1 through `report`; a file with no block uses the defaults; the project file and `--rates-file` replace each other's block and the built-ins; a file with only `cocomo` keeps the built-in hours; `complexity`-only and scope files behave as before. Traces: FR3.1, FR3.3, FR3.4, FR3.5, NFR1.
- [x] Step 7 (Size, implement): in `changes.mjs`, `stageCodeLines(writes, windows, root)` returns the total lines added in `changedFilesInWindows` for one stage (files under `aidlc`, `.kiro` and `.git` are already left out); in `actions.mjs`, `collectRun`, `runReport`'s intent loop and `runExport` read the session file writes (`readFileWrites(sessions)`, already used by `artifacts`) and give each stage its size, or none when there are no sessions. Traces: FR2.1 to FR2.3, FR4.4.
- [x] Step 8 (Size, tests): lines added are summed across the files written in a stage's windows; files under `aidlc`, `.kiro` and `.git` are not counted; a stage with no writes has no size; tests and docs count; with no sessions every stage has none. Traces: FR2.1, FR2.2, FR4.4.
- [x] Step 9 (Report, implement): in `intents.mjs`, `computeHours` rows gain `cocomo` (hours, or null when the stage has no size), the per-intent summary and the total gain the sum of the figures and the number of stages that have one; `formatWithHours` adds a `cocomo h` column beside `adj manual h`, shows `n/a` for a stage with none, and prints a line with the sum and the count (`cocomo h: <sum> over <n> of <m> stages`); the headline and every other figure are untouched; `actions.mjs` passes the sizes and settings in. Traces: FR2.3, FR4.1 to FR4.4.
- [x] Step 10 (Report, tests): an eligible stage shows its figure and an ineligible one shows `n/a`, never 0; the subtotal and total sum only the eligible stages and the count line says how many; the existing figures and the headline equal the current ones for the same input (NFR1); output is identical across two runs (NFR2); with no sessions every stage shows `n/a`. Updates the exact-layout assertions in `hours.test.mjs` and `actions.test.mjs`. Traces: FR2.3, FR4.1 to FR4.4, NFR1, NFR2.
- [x] Step 11 (Export v5, implement): `FORMAT_VERSION` 5; `buildExport` adds `cocomo_hours` per stage (number or null) and no other size information; `CSV_COLUMNS` v5 adds `cocomo_hours` as the last column, with the v1 to v4 header rows still readable (`CSV_COLUMNS_V4` added); `exportProblem` accepts null or a non-negative number and refuses a version above 5; `parseExport` and `csvToExport` read v1 to v5 and keep the key order; `runExport` prints the summary of FR4.2. Traces: FR5.1 to FR5.4, NFR5.
- [x] Step 12 (Export v5, tests): v5 JSON and CSV round trip; v1 to v4 files still parse and have no `cocomo_hours`; version 6 is refused; a negative or text `cocomo_hours` is refused; a field scan shows an export holds the hours and no line counts, paths or file names; key order is fixed. Updates the "newer than this tool reads" and key-order tests. Traces: FR5.1 to FR5.4, NFR2, NFR5.
- [x] Step 13 (Combine, implement): `combineHours` in `actions.mjs` carries each v5 stage's `cocomo_hours` into the rows (null for v1 to v4 files and for stages with none), shows the `cocomo h` column and the count line, and does not recompute it from `--rates-file`. Traces: FR6.1, FR6.2.
- [x] Step 14 (Combine, tests): v5 only, v1 to v4 only, and mixed runs; a v4 file's stages show `n/a`; `--rates-file` changes the manual hours but not `cocomo h`; the newest export per person and intent still wins. Traces: FR6.1, FR6.2.
- [x] Step 15 (Version and docs): bump `package.json` (and the version asserted in `cli.test.mjs`) to 1.7.0; document in the package `README.md` (with the value tables of Appendix A so a person can check them, the size rule, the `cocomo` block, the layering, `n/a` and the count line, export v5, and the limit that COCOMO II is calibrated for about 2 KLOC and up), in `SKILL.md` and in the root `README.md`. Traces: FR7.1, FR7.2.
- [x] Step 16 (Full run): run the whole suite and `npm pack --dry-run`; every requirement FR1 to FR7 has a test. Traces: NFR3.
- [x] Step 17 (Intent-level figure, implement): change requested at Deployment Execution (FR2.3, FR2.4, FR4.2, FR5.1). In `cocomo.mjs`, add `allocateCocomo(sizesByStage, settings)`: the intent figure is `cocomoHours(total lines of the stages that have lines)` and each stage's share is `intent figure x its lines / total lines` (no value for a stage without lines, and none at all when the intent has no lines). In `intents.mjs`, `computeHours` calls it once per intent instead of `cocomoHours` once per stage; stage rows carry their share, the intent subtotal is the intent figure (the sum of the shares), the total is the sum of the intent figures, and the count line stays `cocomo h: <figure> over <n> of <m> stages`. `exportfile.mjs` and `combine` keep the v5 shape: `cocomo_hours` per stage holds the stage's share, and `combine` sums the stored values as before. Traces: FR2.3, FR2.4, FR4.2, FR5.1.
- [x] Step 18 (Intent-level figure, tests): update the tests that expect a per-stage run; add: the shares of an intent add up to the intent figure; with one eligible stage its share is the whole intent figure; with two stages of 3,000 and 1,000 lines the intent figure equals `cocomoHours(4000)` and the shares split 3 to 1, and it is larger than `cocomoHours(3000) + cocomoHours(1000)` at nominal ratings; a stage without lines has no share; intents are computed separately; a `--rates-file` `cocomo` override changes the intent figure; the export stores the shares and `combine` shows the same figures; output is identical across two runs. Traces: FR2.3, FR2.4, FR4.2, FR5.1, FR6.1, NFR2.
- [x] Step 19 (Intent-level figure, docs and full run): update the package `README.md`, `SKILL.md` and the root `README.md` to say the figure is computed once per intent and split by share of lines (and that a running intent's shares move); run the whole suite and `npm pack --dry-run`. Traces: FR7.1, NFR3.

## Requirement to step traceability

| Requirement | Steps |
|---|---|
| FR1.1 to FR1.4 | 3, 4 |
| FR2.1, FR2.2 | 7, 8 |
| FR2.3 | 9, 10, 17, 18 |
| FR2.4 | 17, 18 |
| FR3.1, FR3.4 | 5, 6 |
| FR3.2, FR3.3, FR3.5 | 3, 4, 5, 6 |
| FR4.1 to FR4.3 | 9, 10 |
| FR4.4 | 7, 8, 9, 10 |
| FR5.1 to FR5.4 | 11, 12 |
| FR6.1, FR6.2 | 13, 14 |
| FR7.1, FR7.2 | 15 |
| NFR1 | 2, 6, 10 |
| NFR2 | 4, 10, 12 |
| NFR3 | 2, 16 |
| NFR4 | 1 |
| NFR5 | 11, 12 |
| NFR6 | 3, 4 |

## Files outside the build that the person owns

`aidlc-stage-credits/README.md`, `aidlc-stage-credits/SKILL.md` and the root `README.md` were in the project before this work; Step 15 changes them because the requirements ask for the new figure to be documented (FR7.1). `LICENSE`, `OUTCOMES.md`, `AGENTS.md` and `.gitignore` are not touched. The working tree also holds uncommitted changes from other work (the `assistant.mjs` error-message fix and its tests, and the root `README.md` section on `adjust`); this work builds on them as they are and does not revert them.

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

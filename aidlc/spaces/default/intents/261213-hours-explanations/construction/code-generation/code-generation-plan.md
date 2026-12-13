# Code Generation Plan: explain the manual hours and the COCOMO hours in the report

## Summary

- Builds: an explanation block "How the hours are worked out" at the end of the `report` and `combine` text output and of both HTML pages, with the definitions, the settings in effect and the inputs per intent (or per intent and person)
- Touches: `aidlc-stage-credits/src/` (new `explain.mjs`; `actions.mjs`, `intents.mjs`, `rates.mjs`), `test/` (new `explain.test.mjs`; updates where a test checks that the output ends at the table), `package.json` (1.10.0), `README.md`, `SKILL.md`, the root `README.md`
- Tests: about 14 new unit tests (one or more per requirement group, reading the text and the page as text); the existing suite stays green

## Design

- **`src/explain.mjs` (new, pure, no file access, no clock):**
  - `explainModel(...)` builds one plain object: `kind` (`report` or `combine`), the hours-table source kind (`built-in`, `project` or `flag`, plus whether the built-in hours apply because the file holds only `cocomo`/`assistant`/`complexity`), the complexity limits, the COCOMO settings (report only), the adjustments state (`file`, `off` for `--no-llm-adjust`, `none`), and the rows per intent (report) or per intent and person (combine).
  - `explainText(model)` returns the text block. It starts with an empty line, then `How the hours are worked out:`.
  - `explainHtml(model)` returns the page section: an `h2`, lists, and a table with a caption and `scope` header cells, with all names escaped.
- **The definitions text** is fixed (FR2). The numbers in it come from the model: limits, COCOMO A, B and the scale-factor sum, the multiplier product, hours per person-month, the non-nominal ratings, and the multiplier range from `adjust.mjs`.
- **The source kind** is decided in `actions.mjs` from the options: `--rates-file` given means `flag`. Otherwise `loadRates` reports whether it read the project file. A small addition to `loadRates` returns `kind` and `builtInHours`; the existing `source` field is unchanged.
- **Per-intent inputs (report):**
  - points = distinct stages with a window, not counting the bootstrap stages, plus the requirement IDs. The split comes from the same `complexityPoints` inputs.
  - level as used by the table.
  - lines = the sum of the intent's stage sizes from `stageSizes`.
  - COCOMO figure = the sum of the intent's stage `cocomo` shares, which is the subtotal value (FR4.3).
  - no-rate count from the hours rows.
- **Per-row inputs (combine)** come from the existing `combineHours` data: scope, level, and the `cocomo h` total.

## Steps

Zero-Unit express work: one implementation iteration; code goes to `aidlc-stage-credits/`. Methodology: test-after. Test runner: `node --test` (existing). The commands are scoped in `unit-test-instructions.md`.

- [x] Step 1 (Skeleton): add `aidlc-stage-credits/src/explain.mjs` with its exported function names; no new dependencies. Traces: NFR4.
- [x] Step 2 (Runner): run the existing suite green before any change and record the exact scoped commands. Keep the current `report` and `combine` text output of this project as a baseline inside the project, to check that every earlier line is unchanged. Traces: FR1.5, NFR1.
- [x] Step 3 (Explanation, implement): write `explainModel`, `explainText` and `explainHtml` in `explain.mjs`:
  - the definitions of FR2.1 to FR2.8, with the `combine`-only lines of FR2.8 only for `kind: combine`;
  - the settings of FR3.1 to FR3.5, with the COCOMO settings only for `report`;
  - the per-intent lines of FR4.1, or for `combine` the per intent and person lines of FR4.2;
  - hours to two decimals, points and lines as whole numbers (FR5.4); no path, no clock (FR5.1, FR5.2).
  Traces: FR2.1 to FR2.8, FR3.1 to FR3.5, FR4.1, FR4.2, FR5.1, FR5.2, FR5.3, FR5.4, NFR5.
- [x] Step 4 (Explanation, tests): new `test/explain.test.mjs`. It checks:
  - each definition is present, and the `combine` lines appear only for `combine`;
  - each of the three source kinds is named and no path appears, including when a rates file holds only `cocomo`;
  - the limits and COCOMO values follow the settings given: a non-nominal rating is listed, and all nominal gives one line;
  - the three adjustments states;
  - the per-intent line has points split into stages and IDs, level or `no complexity`, lines or `none`, the COCOMO figure or `n/a`, and the no-rate count;
  - the `combine` rows have scope, level and `cocomo h` or `n/a`;
  - the HTML section is escaped, with an `h2`, a table caption and `scope` cells;
  - the same input gives the same text;
  - the block stays within the line budget of NFR5.
  Traces: FR2, FR3, FR4.1, FR4.2, FR5.1 to FR5.4, NFR2, NFR5.
- [x] Step 5 (Settings source, implement): extend `loadRates` in `rates.mjs` to also return `kind` (`flag`, `project` or `built-in`) and `builtInHours` (true when the built-in hours table is in effect, including a file holding only optional blocks). Keep `source`, `rates`, `limits`, `cocomo` and `assistant` as they are. In `actions.mjs`, derive the adjustments state from the options and from what `loadAdjustments` found. Traces: FR3.1, FR3.3, FR3.5.
- [x] Step 6 (Settings source, tests): `loadRates` gives the right `kind` and `builtInHours` for no file, the project file, `--rates-file`, and a file with only `cocomo`; the existing rates tests stay green. Traces: FR3.1, FR3.3.
- [x] Step 7 (Report, implement): in `runReport`, build the explanation model from what the run already has (`loaded`, levels, sizes, the hours rows, the adjustments state) and the per-intent points split. Append `explainText` after the existing output; nothing before it changes. Pass `explainHtml` to `reportHtml`, which puts the section after the charts and before the notes. Traces: FR1.1, FR1.3, FR1.5, FR4.1, FR4.3.
- [x] Step 8 (Report, tests):
  - the text output of a fixture run equals the old output followed by the block;
  - the block's COCOMO figure per intent equals that intent's subtotal `cocomo h`;
  - an intent without requirements traceability shows `no complexity`;
  - an intent without writes shows `none` and `n/a`;
  - the page has the section after the charts and before the notes;
  - a bad rates file or an unknown intent still fails the same way with no block.
  Traces: FR1.1, FR1.3, FR1.5, FR4.1, FR4.3, NFR1.
- [x] Step 9 (Combine, implement): in `runCombine`, append the block after the hours table and its notes when the hours table is printed, and none with "not available". Pass the section to `combineHtml`, which places it after the charts and before the notes. Traces: FR1.2, FR1.3, FR2.8, FR4.2.
- [x] Step 10 (Combine, tests):
  - v5 and mixed inputs give the block with one line per intent and person, and with the `combine` definitions;
  - a v1-only input that prints "not available" gives no block;
  - the existing lines are unchanged;
  - the page has the section;
  - names are escaped.
  Traces: FR1.2, FR1.3, FR2.8, FR4.2, NFR1.
- [x] Step 11 (Export unchanged): a test that `export` standard output and the export file have no block and are unchanged. Traces: FR1.4.
- [x] Step 12 (Existing tests): run the whole suite. Where a test checks that the `report` or `combine` text ends at the table, or compares the full output, update it to allow or expect the block, keeping every line it checks. Traces: NFR3.
- [x] Step 13 (Version and docs):
  - bump `package.json`, and the version asserted in `cli.test.mjs`, to 1.10.0;
  - in `README.md` and the root `README.md`, say that `report`, `combine` and the pages end with "How the hours are worked out" and what it holds;
  - in `SKILL.md`, say the same, and that the block is part of the output to show.
  Change only those sections. Traces: FR6.1, FR6.2, FR6.3.
- [x] Step 14 (Full run): run the whole suite and `npm pack --dry-run`. Run `report`, `report --html` and `combine --html` on this project into scratch files inside the project. Check that the text before the block equals the Step 2 baseline, the block has one line per intent, the page has the section, and nothing names a path. Then remove the scratch files. Traces: NFR1, NFR2, NFR5.

## Requirement to step traceability

| Requirement | Steps |
|---|---|
| FR1.1 | 7, 8 |
| FR1.2 | 9, 10 |
| FR1.3 | 7, 8, 9, 10 |
| FR1.4 | 11 |
| FR1.5 | 2, 7, 8 |
| FR2.1 to FR2.7 | 3, 4 |
| FR2.8 | 3, 4, 9, 10 |
| FR3.1, FR3.3 | 3, 4, 5, 6 |
| FR3.2, FR3.4 | 3, 4 |
| FR3.5 | 3, 4, 5 |
| FR4.1 | 3, 4, 7, 8 |
| FR4.2 | 3, 4, 9, 10 |
| FR4.3 | 7, 8 |
| FR5.1 to FR5.4 | 3, 4 |
| FR6.1 to FR6.3 | 13 |
| NFR1 | 2, 8, 10, 14 |
| NFR2 | 4, 14 |
| NFR3 | 12 |
| NFR4 | 1 |
| NFR5 | 3, 4, 14 |

## Files outside the build that the person owns

`aidlc-stage-credits/README.md`, `aidlc-stage-credits/SKILL.md` and the root `README.md` were in the project before this work. Step 13 changes them because FR6.1 and FR6.2 ask for the explanation to be documented. `LICENSE`, `OUTCOMES.md`, `AGENTS.md` and `.gitignore` are not touched, and neither are the rates and adjustments files under `aidlc/`, `patrick.json` or `rep.html`.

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

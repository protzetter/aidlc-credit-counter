# Code Generation Plan: a clearer "How the hours are worked out" block

## Summary

- Builds: a rewritten explanation block that says "hours" in words, explains each figure with a formula and a worked example, prints the hours table in effect for the scopes in the run, and says how to change it, on every surface (text report, `--html` pages, `combine`, dashboard)
- Touches: `aidlc-stage-credits/src/` (new `labels.mjs`, `explain.mjs`, `rates.mjs`, `intents.mjs`, `actions.mjs`, `charts.mjs`), the dashboard app and its committed bundle, tests, four documents
- Tests: about 14 new or rewritten tests (one targeted regression each for FR1, FR3, FR5, FR6, FR8) plus every pinned string of the existing 247 tests updated

## Approach

Methodology: test-after (org default; bugfix scope adds a targeted regression and keeps the existing suite green). Implement a layer, then write and run its tests.

```mermaid
flowchart LR
  L[labels.mjs: every hours word once] --> I[intents.mjs and actions.mjs headings, headline, charts]
  R[loaded rates, source, limits] --> M[explainModel: adds rates, source, scope per row]
  M --> T[hoursTable: stage x small, medium, large per scope]
  M --> X[worked example: first intent, first stage with hours]
  T --> E[explainText and explainHtml]
  X --> E
  E --> TXT[report and combine text]
  E --> PAGE[report and combine HTML pages]
  E --> DASH[dashboard explanationHtml]
```

## Design decisions (they settle the open points of the advisory review)

- **D1 Worked example (R-01).** From the rows the report already has: the first intent in the report (the order of the report table, which is the order of `intents.json`), and in it the first stage in the report's stage order whose manual hours are above 0 and which has an actual time. In `combine` the same rule runs over the combined rows (first intent, first person, first stage with manual hours above 0); its actual hours are the exported elapsed hours. The example prints the real numbers, for example "<intent>, <stage> (scope <scope>, level <level>): manual hours 89.60 ...". A test pins the rule with a fixture whose first stage has 0 hours.
- **D2 Width (R-02).** The limit of 100 characters covers every line of the block (prose, list items, the hours table rows). The main report table above the block keeps following its headings and is not limited. A scope or stage name that would overflow is never cut: prose wraps at word boundaries and a name longer than the line sits alone on its line. Hours table rows contain only the stage name and numbers (the scope name is in the caption), so a 40-character scope name still fits; a test uses one.
- **D3 Edge cases (R-03).** An intent with no scope in `intents.json` uses the `default` scope (as the calculation does) and the table says so. A scope without its own entry in the rates file shows the table of the `default` scope it falls back to, and the caption says "scope X has no entry, so the default scope applies". A scope with only `default` shows every stage resolved from it, each marked "from default". A scope where every stage is 0 prints no rows and only the zero-hours line. Several scopes give one table each; the intents and levels using a scope are listed under its caption, and a level name that no intent has is not marked.
- **D4 Fixed words (R-04).** The five headings, verbatim: `What each figure means`, `Settings in effect`, `The hours table in effect`, `How to change the hours table`, `Inputs per intent` (`Inputs per intent and person` in `combine`). The block title stays `How the hours are worked out`. Each definition is one sentence of at most 30 words, and the formula and the example follow on their own lines.
- **D5 Counts (R-05).** "33 stages in 4 scopes" is computed from the built-in table (`STAGES.length`, the scope keys of the built-in rates).
- **D6 Decimals (R-06).** In the block every hours figure has 2 decimals, and so does the headline of the text report (as today). The dashboard formatter (thousands separator, 1 decimal) is unchanged outside the block.
- **D7 `--rates-file` path (R-07).** The path is not printed, as today: it can be a private location and the block is meant to be shared. The block names the project file `aidlc/stage-credits-rates.json`, which is a fixed project-relative name.
- **D8 Dashboard table (R-08).** The dashboard receives the table inside `explanationHtml`, made by the same `explainHtml` as the pages, so there is one source. The table sits in the existing scrollable frame of `.explain__body` (CSS `overflow-x: auto`); a test checks the frame rule and a screenshot at 390 px checks that the page itself does not scroll sideways.
- **D9 Version.** The change is released as 1.14.0 at the release step (assumption of the requirements); the version bump is not part of this stage.

## Assumptions

- No new command, no file format change, no change to any calculation or rate value (requirements, out of scope).
- The word "adjusted" replaces `adj` everywhere, including column headings; the text table widths change accordingly.
- Test strings of the 247 existing tests are updated, never weakened; the guards `doesNotMatch(.../cocomo h:/)` become guards for `COCOMO hours:`.
- `aidlc-stage-credits/dashboard/dist/` is rebuilt with the committed build command and committed.

## Steps

- [x] **Step 1: Project structure and configuration skeleton.** Add `aidlc-stage-credits/src/labels.mjs`: one frozen object holding every visible word of the figures (`manual hours`, `actual hours`, `saved hours`, `adjusted manual hours`, `adjusted saved hours`, `COCOMO hours`, `lines per hour`, the unit word `hours`) and a helper `hoursText(n)` that writes `12.00 hours`. No other configuration changes. (FR1)
- [x] **Step 2: Verify the existing test runner and record the unit-scoped command.** Runner is `node --test`; commands are in `unit-test-instructions.md`; run the suite once for the baseline (247 tests). (NFR7)
- [x] **Step 3: Labels in the report layer, implement.** Use `labels.mjs` in `src/intents.mjs` (`reportModel` head, `hoursHeadline`, KPI figures, chart series labels and their `unit`), `src/actions.mjs` (combine head and chart labels, calibrate head and title, note texts), `src/charts.mjs` (hover unit) and the text and HTML tables built from them. Spell `adj` as "adjusted". Keep export field names, file keys and options unchanged. (FR1.1, FR1.2, FR1.3, FR1.6)
- [x] **Step 4: Labels in the report layer, tests.** Update every pinned string in `test/actions.test.mjs`, `test/hours.test.mjs`, `test/charts.test.mjs`, `test/html.test.mjs`, `test/cli.test.mjs`, `test/calibrate.test.mjs` (whole-output equality with the new column widths, headline, chart titles, the `cocomo h:` guards rewritten as `COCOMO hours:` guards) and add a targeted regression `FR1` that scans the text report, the combine text, the calibrate text and both HTML pages for a stray `\bh\b` unit or `adj ` label, while `elapsed_hours` and `cocomo_hours` stay in the export. (FR1, FR1.6, NFR7)
- [x] **Step 5: The hours table, implement.** In `src/rates.mjs` add the pure `hoursTable(rates, scope)` returning `{scope, entryExists, rows:[{stage, small, medium, large, fromDefault:{small,medium,large}}], zeroStages:[...]}` using `resolveHours` for every stage of `STAGES` and level, and `builtInCounts()` (stage count, scope names) from the built-in table. Extend `explainModel` in `src/explain.mjs` with `rates`, `scopes` (each row's scope, `default` when none) and the worked-example inputs; add the pure `workedExample(model, hoursRows)` implementing D1. (FR3.1, FR5.1, FR5.3, FR5.4, D1, D3, D5)
- [x] **Step 6: The hours table, tests.** `test/rate-table.test.mjs`: table resolved with the fallback chain (level value, level default, scope value, scope default, `default` scope), `from default` marks, a scope with no entry, a scope with only `default`, an all-zero scope (no rows, the zero line), several scopes, stages in `STAGES` order, built-in counts computed (not typed), and a regression `FR5`. (FR5, NFR7)
- [x] **Step 7: The block text and page, implement.** Rewrite `explainText` and `explainHtml` in `src/explain.mjs` with the five headings of D4, definitions with formula and the worked example (FR3), the three marks `no rate`, `no complexity`, `*` and `n/a` explained (FR3.3), each setting with how to change it (FR4), the hours table per scope with the used levels marked and the source in its caption (FR5), the steps to change it (FR6: file, `--rates-file`, replace rule, fallback, zero or more, JSON example, how to start, how to see the effect, `calibrate` writes only factors), and the inputs with the scope (FR7). Lines wrap at 100 (D2); HTML escapes every name and uses a captioned, scoped, right-aligned table. `combine` gets the same parts with its notes (rates of the machine running it, exports hold no manual hours). (FR2 to FR8, NFR1, NFR3, NFR4)
- [x] **Step 8: The block, tests.** Rewrite `test/explain.test.mjs` for the new words and add the regressions `FR3` (definition, formula and example from the data, D1 rule with a first stage of 0 hours, no example when no stage has hours), `FR5` (table in the text and the page, used levels marked, 40-character scope name keeps every line at most 100 characters), `FR6` (every step and the JSON example present, the example is valid input for `parseRates`), `FR8` (report text, combine text, report page, combine page, dashboard `explanationHtml` carry the block; `export` and an empty combine do not) and `NFR1` (hostile scope and stage names escaped), and the same-input same-bytes check. (FR2 to FR8, NFR1 to NFR4, NFR7)
- [x] **Step 9: Callers, implement and test.** Pass `loaded.rates`, `loaded.source`, `loaded.kind` and each intent's scope into the model in `collectReportRun` and `runCombine` (and through `runDashboard`); `reportExplainRow` carries the scope. Add `test/actions.test.mjs` cases that run `runReport`, `runCombine` and `runDashboard` and read the table and steps from the output. (FR5.5, FR8)
- [x] **Step 10: Dashboard app, implement.** Update `dashboard/src/Header.jsx`, `IntentDetail.jsx`, `Explanation.jsx` and `model.js` (tile and table headings `Actual hours`, `Manual hours`, `Estimated saved hours`, `Adjusted manual hours`, `COCOMO hours`; `1,613.6 hours`; the definitions line; `savedFigure`, `byHandLine`, the explanation toggle text) and `styles.css` only where the table needs the frame. Update `dashboard/test/model.test.mjs`. Rebuild the bundle with `npm run build --prefix aidlc-stage-credits/dashboard`. (FR1.4, FR8, FR8.1, NFR5)
- [x] **Step 11: Environment and build configuration.** No configuration change beyond Step 10's rebuild; run the full package tests and confirm the NFR1 bundle test (no eval, fetch or external resource) still passes.
- [x] **Step 12: End-to-end check.** Run `report`, `report --html`, `combine` on two exports, `calibrate` (without `--yes`) and `dashboard` against this project; read the block in each; grep the outputs and the sources for a remaining `\bh\b` unit or `adj ` label; take screenshots of the dashboard explanation (a test copy with the explanation opened) at 1440 and 390 px and look at them. Delete test copies. (FR1 to FR8)
- [x] **Step 13: Documentation and traceability.** Update `README.md`, `aidlc-stage-credits/README.md`, `aidlc-stage-credits/SKILL.md` and `docs/estimation_user_manual.md` (new words, the table display, how to change it, the glossary and the Mermaid labels) and write `code-summary.md` and `traceability.json`. (FR9)

## Requirement traceability

| Requirement | Steps |
|---|---|
| FR1, FR1.1, FR1.2, FR1.3, FR1.6 | 1, 3, 4 |
| FR1.4 | 10 |
| FR1.5, FR9 | 13 |
| FR2, FR4, FR7 | 7, 8 |
| FR3, FR3.1, FR3.2, FR3.3 | 5, 7, 8 |
| FR5, FR5.1, FR5.2, FR5.3, FR5.4 | 5, 6, 7, 8 |
| FR5.5 | 7, 9 |
| FR6, FR6.1, FR6.2, FR6.3, FR6.4, FR6.5 | 7, 8 |
| FR8, FR8.1 | 7, 8, 9, 10 |
| NFR1, NFR2, NFR3, NFR4 | 7, 8 |
| NFR5 | 10, 11 |
| NFR6 | 3, 4, 11 |
| NFR7 | 2, 4, 6, 8, 9 |

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "bugfix",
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
      "Include a targeted regression for the bug or vulnerability.",
      "Keep the existing test suite green."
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
  "input_sha256": "sha256:1a2acef8d1bf61e7b2941866d3aff9e24b4426a1a0fca2de857e95e676753b6a",
  "contract_sha256": "sha256:8f12f074fd574e7586cf3515ac7ab8995a5e02dbd3d9a466e5849fab3dd56743"
}
```

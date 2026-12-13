# Code Generation Plan: graphs on the HTML pages

## Summary

- Builds: inline-SVG graphs (credits per intent and per stage, hours per intent, saved hours, a timeline per intent, and for `combine` credits, hours and elapsed hours per stage) with legend buttons driven by a small inline script, and a small summary table in place of the large stage table, on the pages written by `report --html` and `combine --html`
- Touches: `aidlc-stage-credits/src/` (new `charts.mjs`; `html.mjs`, `intents.mjs`, `actions.mjs`), `test/` (new `charts.test.mjs`; updates to `html.test.mjs`, `actions.test.mjs`, `cli.test.mjs`), `package.json`, `README.md`, `SKILL.md`, the root `README.md`
- Tests: about 16 new unit tests, at least one per requirement group, reading the generated SVG and page as text; the text output stays byte-identical; the existing tests stay green except the 1.8.0 page tests that expect the stage table on the page

## Assumptions

- No data-model elements and no file format changes: the graphs are an output only.
- The chart code is pure (no clock, no file access) and takes plain numbers and labels, so the same input gives the same bytes.
- The 1.8.0 rule "no script" becomes "no outside resource and no inline event-handler attributes; one small inline script for the legend buttons only" (assumption A1 of the requirements).

## Steps

Zero-Unit express work: one implementation iteration; code goes to `aidlc-stage-credits/`. Methodology: test-after. Test runner: `node --test` (existing), commands scoped in `unit-test-instructions.md`.

- [x] Step 1 (Skeleton): add `aidlc-stage-credits/src/charts.mjs` (empty exports); no new dependencies. Traces: NFR5.
- [x] Step 2 (Runner): run the existing suite green before any change and record the exact scoped commands; capture the text output of `report` and `combine` for the existing fixtures as the byte-identical baseline. Traces: NFR1, NFR4.
- [x] Step 3 (Charts, implement): in `charts.mjs`, `barChart` (horizontal bars, categories with one or several series, a title and description, labelled axis with round tick values, a zero baseline, negative values drawn to the left, a value label per bar, an SVG `title` with the exact value and name per bar, `role="img"` with an accessible name and description, no bar for a missing value), `timelineChart` (one row per stage, time axis from the earliest start to the latest end in UTC, at least 2 px wide segments, an SVG `title` with stage, start, end and hours), `legend` (one `button` per series with `aria-pressed`, its label and a colour swatch), the palette (distinguishable with common colour-vision differences, text contrast enforced, series also told apart by label and position), and `CHART_SCRIPT` (inline, plain, no `eval`, no inline event-handler attributes, no network or storage: a legend button hides or shows its series and the bars, labels and axis ticks are redrawn for the visible series; with the script off every series is drawn). All text is escaped. Pure functions. Traces: FR2.5, FR4.1 to FR4.6, FR5.1, FR5.2, NFR5, NFR7.
- [x] Step 4 (Charts, tests): bar values and widths follow the data on a shared scale; a missing value draws no bar; a negative value is drawn left of the zero line; the axis ticks are round and cover the data; hiding a series in the script data model rescales (tested on the pure scale function the script is built from); the timeline places a segment by its times and keeps short ones at 2 px; names with `<`, `>`, `&` and quotes are escaped everywhere; each chart has `role="img"`, a title and a description; legend buttons are `button` elements with `aria-pressed`; the script text has no `eval`, no `fetch`, no `XMLHttpRequest`, no storage and no `on...=` attribute anywhere on the page; the same input gives the same bytes. Traces: FR2.5, FR4.1 to FR4.6, FR5.1, FR5.2, FR6.1, NFR2, NFR7.
- [x] Step 5 (Report page, implement): in `intents.mjs`/`actions.mjs`, give the report model the plain numbers and the audit windows per stage it needs (credits, hours, `cocomo` or null, windows with start and end, an open window ending at the audit's last time as in the hours), and change `reportHtml` to the layout of FR1.1: headline and counts line, the small summary table (one row per intent with its figures, the "outside any stage" credits and the TOTAL), then the graphs of FR2.1 to FR2.5 (each intent's stage charts inside an open `details`), then the footnote; the large stage table is no longer on the page. `renderPage` in `html.mjs` takes the charts, CSS for them and the script only when charts are present, and keeps "no outside resource". The text report is untouched. Traces: FR1.1, FR1.3, FR1.4, FR2.1 to FR2.5, FR5.3, FR6.2, FR6.3.
- [x] Step 6 (Report page, tests): the page holds the headline, the counts line, the summary table with every figure of the text subtotals and TOTAL, a credits-per-intent chart whose bars match the credits, a credits-per-stage chart per intent, the hours chart with the four series and no `cocomo h` bar for an intent without a figure, the saved-hours chart with a negative value left of zero, a timeline per intent built from the audit windows, no stage table, the footnote when the text prints it; the text output equals the Step 2 baseline; two runs give identical files; the page holds no date from the clock. Traces: FR1.1, FR1.3, FR1.4, FR2.1 to FR2.5, FR4.5, FR6.1, FR6.3, NFR1, NFR2.
- [x] Step 7 (Combine page, implement): give the combine model plain numbers (credits per intent and person, hours per intent and person, elapsed hours per stage from the exports) and change `combineHtml` to the layout of FR1.2: headline with notes, the small summary table (one row per intent and person, and the `TEAM TOTAL` row), the graphs of FR3.1 to FR3.3 (the elapsed-hours chart per intent inside an open `details`), and the notes about files left out or skipped. No timeline on this page. Traces: FR1.2, FR1.3, FR3.1 to FR3.3.
- [x] Step 8 (Combine page, tests): v5-only, mixed and v1-only inputs give a page with the summary table, the credits and hours charts per intent and person, the elapsed-hours chart per intent, no timeline, no stage table, the notes, and escaped names; a missing `cocomo h` draws no bar; the text output equals the Step 2 baseline. Traces: FR1.2, FR1.3, FR3.1 to FR3.3, FR4.5, FR4.6, NFR1.
- [x] Step 9 (Page tests updated): replace the 1.8.0 page tests that expect the stage table or "no script" with tests of FR1 to FR6 (every `--html` rule of 1.8.0 about the file stays tested: option forms, usage error, refusal without `--force`, atomic write, missing folder, failure writes nothing); check the page has no `<link`, no `<img`, no `http` address, no inline event-handler attribute, exactly one `<script>` block and no outside resource. Traces: FR1.4, FR4.1, FR4.3, FR4.4, NFR3, NFR7.
- [x] Step 10 (Version and docs): bump `package.json` (and the version asserted in `cli.test.mjs`) to 1.9.0; describe the graphs, the summary table, the legend buttons, the timeline and what it needs, that the page needs no network, and that stage-level values are in the value labels and hover text (the text report keeps the full table), in `README.md`, `SKILL.md` and the root `README.md`. Traces: FR7.1, FR7.2.
- [x] Step 11 (Full run): run the whole suite and `npm pack --dry-run`; write a real page with `report --html` and `combine --html` into scratch files inside the project, check them by reading the SVG and script text (counts of charts, bars, legend buttons, no outside reference), time the report page generation for all intents, then remove the scratch files. Traces: NFR4, NFR6.

## Requirement to step traceability

| Requirement | Steps |
|---|---|
| FR1.1, FR1.3 | 5, 6 |
| FR1.2 | 7, 8 |
| FR1.4 | 2, 5, 6, 9 |
| FR2.1 to FR2.4 | 5, 6 |
| FR2.5 | 3, 4, 5, 6 |
| FR3.1 to FR3.3 | 7, 8 |
| FR4.1 to FR4.4 | 3, 4, 9 |
| FR4.5 | 3, 4, 6, 8 |
| FR4.6 | 3, 4, 8 |
| FR5.1, FR5.2 | 3, 4 |
| FR5.3 | 5 |
| FR6.1 | 4, 6 |
| FR6.2, FR6.3 | 5, 6 |
| FR7.1, FR7.2 | 10 |
| NFR1 | 2, 6, 8 |
| NFR2 | 4, 6 |
| NFR3 | 9 |
| NFR4 | 2, 11 |
| NFR5 | 1, 3 |
| NFR6 | 11 |
| NFR7 | 3, 4, 9 |

## Files outside the build that the person owns

`aidlc-stage-credits/README.md`, `aidlc-stage-credits/SKILL.md` and the root `README.md` were in the project before this work; Step 10 changes them because the requirements ask for the graphs to be documented (FR7.1). `LICENSE`, `OUTCOMES.md`, `AGENTS.md` and `.gitignore` are not touched. The rates and adjustments files under `aidlc/` and `patrick.json` are not touched.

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

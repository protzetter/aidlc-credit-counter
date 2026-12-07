# Code Generation Plan: HTML form of `report` and `combine`

## Summary

- Builds: a `--html <file>` option (with `--force`) on `report` and `combine` that also writes a self-contained, script-free HTML page with the same content as the text output
- Touches: `aidlc-stage-credits/src/` (new `html.mjs`; `intents.mjs`, `actions.mjs`, `cli.mjs`), `test/` (new `html.test.mjs`; updates to `actions.test.mjs`, `hours.test.mjs`, `cli.test.mjs`), `package.json`, `README.md`, `SKILL.md`, the root `README.md`
- Tests: about 14 new unit tests, at least one per requirement group; the text output is checked to stay byte-identical without `--html`; the existing tests stay green

## Assumptions

- No data-model elements. No file format changes: the HTML is an output only.
- To keep the text output byte-identical and the HTML in step with it, the report and the combine output are first described as a small data model (head, groups of rows, subtotal, outside and total rows, notes) that the text renderer and the HTML renderer both read.

## Steps

Zero-Unit express work: one implementation iteration; code goes to `aidlc-stage-credits/`. Methodology: test-after. Test runner: `node --test` (existing), commands scoped in `unit-test-instructions.md`.

- [x] Step 1 (Skeleton): add `aidlc-stage-credits/src/html.mjs` (empty exports); no new dependencies. Traces: NFR5.
- [x] Step 2 (Runner): run the existing suite green before any change and record the exact scoped commands; capture the text output of `report` and `combine` for the existing test fixtures as the byte-identical baseline for Step 4 and Step 6. Traces: NFR1, NFR4.
- [x] Step 3 (Page, implement): in `html.mjs`, `escapeHtml(text)`; `renderTable({caption, head, rows, numeric})` (a real table: caption, header cells with `scope`, numeric cells right-aligned, separator and subtotal rows styled); and `renderPage({title, headline, notes, sections})` returning one HTML5 document with `lang`, charset, viewport, a title, inline CSS (dark text on a light background, no colour-only meaning) and no script, link, image or other outside resource, and no date or time. Pure functions. Traces: FR4.1 to FR4.4, NFR3, NFR5, NFR6.
- [x] Step 4 (Report model, implement and test): in `intents.mjs`, split `formatWithHours` into a model builder (`reportModel`: head, groups with their stage rows and subtotal, the outside row, the total row, the limited-multiplier footnote) and the existing text renderer, so the text is byte-identical; add `reportHtml(model, headline, summaryLine)` using `html.mjs`. A test compares the text with the Step 2 baseline for one and for several intents, and checks that the page holds every cell of the model, `n/a` for a stage with no `cocomo h` figure, the intent names with their level, the footnote, and the headline. Traces: FR2.1, FR2.2, FR4.2, FR4.3, NFR1, NFR2.
- [x] Step 5 (Combine model, implement and test): in `actions.mjs`, split the combine output the same way (per-intent credits tables with the team total, the hours block with its headline and `TEAM TOTAL` row, and the notes about files left out or skipped) into a model, the existing text renderer (byte-identical against the Step 2 baseline) and an HTML renderer. A test checks the page holds the same figures as the text for v5-only, mixed and v1 inputs, and that names with `<`, `>`, `&` and quotes are escaped. Traces: FR3.1, FR4.2, NFR1, NFR2, NFR3.
- [x] Step 6 (Write and options, implement): in `actions.mjs`, `writeHtmlFile(target, html, force)` (refuses an existing file without `force` with a message that names it, writes through a temporary file beside it and a rename, and reports a missing folder or an unwritable path); `runReport` and `runCombine` take `html` and `force`: the text is printed as before; a command that fails writes nothing; a refused or failed write keeps the figures on screen, puts the message on standard error and exits 1; a combine with no usable file writes no page. In `cli.mjs`, `--html <file>` and `--html=<file>` for `report` and `combine`, `--force` for both (it already exists for `export`), a missing value is a usage error, and `USAGE` lists both. Traces: FR1.1 to FR1.4, FR3.2, FR5.1 to FR5.3.
- [x] Step 7 (Write and options, tests): `report --html` and `combine --html` write the page and still print the text; both option forms are read; a missing value gives the usage; an existing file is refused without `--force` and replaced with it; a failed command writes nothing; a missing folder gives exit 1; the page has no `<script`, no `http`-style outside reference, no `<link` and no `<img`; the same input gives byte-identical files; the page holds no date. Traces: FR1.1 to FR1.4, FR3.2, FR4.1, FR4.4, FR5.1 to FR5.3, NFR2.
- [x] Step 8 (Version and docs): bump `package.json` (and the version asserted in `cli.test.mjs`) to 1.8.0; document `--html` and `--force` for `report` and `combine` in `README.md`, `SKILL.md` and the root `README.md`, with what the page holds, that it is a plain file the person opens or shares, a short note on publishing it themselves (a release asset, a web page), and that nothing is uploaded. Traces: FR6.1, FR6.2.
- [x] Step 9 (Full run): run the whole suite and `npm pack --dry-run`; write a real page with `report --html` and `combine --html` into a scratch file inside the project and check it by reading it, then remove it; every requirement FR1 to FR6 has a test. Traces: NFR4.

## Requirement to step traceability

| Requirement | Steps |
|---|---|
| FR1.1 to FR1.4 | 6, 7 |
| FR2.1, FR2.2 | 4 |
| FR2.3 | 6, 7 |
| FR3.1 | 5 |
| FR3.2 | 6, 7 |
| FR4.1, FR4.4 | 3, 7 |
| FR4.2, FR4.3 | 3, 4, 5 |
| FR5.1 to FR5.3 | 6, 7 |
| FR6.1, FR6.2 | 8 |
| NFR1, NFR2 | 2, 4, 5, 7 |
| NFR3 | 3, 5 |
| NFR4 | 2, 9 |
| NFR5 | 1, 3 |
| NFR6 | 3 |

## Files outside the build that the person owns

`aidlc-stage-credits/README.md`, `aidlc-stage-credits/SKILL.md` and the root `README.md` were in the project before this work; Step 8 changes them because the requirements ask for the new option to be documented (FR6.1). `LICENSE`, `OUTCOMES.md`, `AGENTS.md` and `.gitignore` are not touched. The rates and adjustments files under `aidlc/` and `patrick.json` are not touched.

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

# Code Generation Plan: complexity-based manual-hours estimate

## Summary

- Builds: complexity measured from the intent's AI-DLC record (small, medium, large), hours per level in the rates (built-in and file), the level shown in the report, export format v3 and `combine` using it
- Touches: `aidlc-stage-credits/src/` (new `complexity.mjs`; `rates.mjs`, `intents.mjs`, `project.mjs`, `exportfile.mjs`, `actions.mjs`), `test/`, `package.json`, `README.md`, `SKILL.md`
- Tests: about 14 new unit tests, one per requirement group, plus updates to the tests the old behaviour breaks; the existing 68 tests stay green

## Assumptions

- No data-model elements beyond the requirements: the v3 export adds one field, `complexity` (the level name, empty for no complexity), asked for by FR4.1. The rates file adds optional `levels` and `complexity` fields, asked for by FR2.1.

## Steps

Zero-Unit express work: one implementation iteration; code goes to `aidlc-stage-credits/`. Methodology: test-after (implement a layer, then write and run its tests). Test runner: `node --test` (existing), commands scoped in `unit-test-instructions.md`.

- [x] Step 1 (Skeleton): add `aidlc-stage-credits/src/complexity.mjs` (empty exports); no new dependencies. Traces: NFR4.
- [x] Step 2 (Runner): run the existing 68 tests green before any change and record the exact scoped commands. Traces: NFR1, NFR3.
- [x] Step 3 (Measure, implement): in `complexity.mjs`, `BOOTSTRAP_STAGES`, `DEFAULT_LIMITS` (`small_max` 20, `medium_max` 45), `complexityPoints(windows, idCount)` (distinct stages with a window, bootstrap excluded, plus the ID count), and `levelFor(points, limits)`. In `project.mjs`, `readRequirementIdCount(root, space, intent)` reads the `ids` list length of `inception/requirements-analysis/traceability.json`; a missing, unreadable or empty file gives `null`. Traces: FR1.1 to FR1.4.
- [x] Step 4 (Measure, tests): points count stages without bootstrap stages plus IDs; levels at the limits 20, 21, 45, 46; no `traceability.json`, bad JSON and an empty `ids` list give no complexity; no setter exists. Traces: FR1.1 to FR1.4.
- [x] Step 5 (Rates, implement): in `rates.mjs`, `LEVELS` (`small`, `medium`, `large`); built-in `levels.small` and `levels.large` per scope (`poc`, `refactor`, `express`, `default`) as half and double of the medium hours, every stage covered, bootstrap stages 0; `parseRates` accepts a scope's optional `levels` (known names only, each with `default` and `stages`) and a top-level `complexity` object with `small_max` and `medium_max` in increasing order; errors name file, scope, level and stage; `loadRates` returns `limits` (the file's, else the defaults); `resolveHours(rates, scope, stage, level)` follows FR2.3, with no level meaning the medium chain. Traces: FR2.1 to FR2.6.
- [x] Step 6 (Rates, tests): built-in small and large cover every stage and are half and double of medium; level value, level default then medium chain; no level uses the medium chain; `--rates-file` without `levels` falls back to medium; an unknown level, a negative value and limits out of order are refused with names; a project file replaces the built-ins. Traces: FR2.1 to FR2.6.
- [x] Step 7 (Hours and report, implement): `computeHours(audits, scopes, rates, complexity)` takes an intent-to-level map; rows and the per-intent summary carry the level and use the level's hours; `hoursHeadline` also says how many intents had no complexity and that their manual hours are the unscaled medium figures; `formatIntentsReport` shows the level (or `no complexity`) beside the intent name. `runReport` and `collectRun` in `actions.mjs` measure each intent's level (Step 3) with the loaded limits and pass it in. Traces: FR3.1 to FR3.3.
- [x] Step 8 (Hours and report, tests): an intent with `traceability.json` gets its level's hours; one without is marked `no complexity` and equals the 1.3.0 figure; the headline counts intents without complexity; credit columns equal 1.3.0's (NFR1); output is identical across two runs (NFR2). Updates the exact-layout assertions in `hours.test.mjs`. Traces: FR3.1 to FR3.3, NFR1, NFR2.
- [x] Step 9 (Export v3, implement): `FORMAT_VERSION` 3; `buildExport` adds `complexity` (level or empty); `CSV_COLUMNS` v3 adds `complexity` after `scope`, v1 and v2 header rows stay readable; `exportProblem` accepts empty or one of the three level names and refuses a version above 3; `parseExport` and `csvToExport` read v1, v2 and v3 and keep the key order; `runExport` passes the intent's level and prints the new screen summary. Traces: FR4.1 to FR4.4.
- [x] Step 10 (Export v3, tests): v3 JSON and CSV round trip; v1 and v2 files still parse; version 4 is refused; an unknown level is refused; an empty level is accepted (updates the "newer than this tool reads" and key-order tests). Traces: FR4.1 to FR4.3, NFR2, NFR5.
- [x] Step 11 (Combine, implement): `combineHours` uses each v3 export's level in `resolveHours`; a v1 or v2 export, or a v3 one with an empty level, uses the medium chain and shows `no complexity`; the headline and the note count them; v1 keeps its blank hours. Traces: FR5.1 to FR5.3.
- [x] Step 12 (Combine, tests): v3 only, v1 and v2 only, and mixed runs; different levels give different manual hours with the same credits; a `--rates-file` changes the manual hours but not the credits. Traces: FR5.1 to FR5.3.
- [x] Step 13 (Version and docs): bump `package.json` (and the version asserted in `cli.test.mjs`) to 1.4.0; document in `README.md` and `SKILL.md` how complexity is measured, the levels and limits, the rates file `levels` and `complexity` fields, the built-in half and double rule, `no complexity`, and export v3; update `USAGE` text if it names the format. Traces: FR6.1, FR6.2.
- [x] Step 14 (Full run): run the whole suite and `npm pack --dry-run`; every requirement FR1 to FR6 has a test. Traces: NFR3.

## Requirement to step traceability

| Requirement | Steps |
|---|---|
| FR1.1 to FR1.4 | 3, 4 |
| FR2.1 to FR2.6 | 5, 6 |
| FR3.1 to FR3.3 | 7, 8 |
| FR4.1 to FR4.4 | 9, 10 |
| FR5.1 to FR5.3 | 11, 12 |
| FR6.1, FR6.2 | 13 |
| NFR1 | 2, 8 |
| NFR2 | 8, 10 |
| NFR3 | 2, 14 |
| NFR4 | 1 |
| NFR5 | 10 (an export holds a level name only) |

## Files outside the build that the person owns

`aidlc-stage-credits/README.md` and `aidlc-stage-credits/SKILL.md` were in the project before this work; Step 13 changes them because the requirements ask for the new behaviour to be documented (FR6.1). The root `README.md`, `LICENSE`, `OUTCOMES.md`, `AGENTS.md` and `.gitignore` are not touched.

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

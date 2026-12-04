# Code Generation Plan: manual-hours estimates and hours saved

## Summary

- Builds: manual-hours rates (file, defaults, `--rates-file`), the hours-saved headline in report, export v2 and combine
- Touches: `aidlc-stage-credits/src/` (new `rates.mjs`; `intents.mjs`, `exportfile.mjs`, `actions.mjs`, `cli.mjs`, `lib.mjs`), `test/`, `package.json`, `README.md`, `SKILL.md`
- Tests: about 15 new unit tests, one per requirement group, plus updates to the tests the old behaviour breaks; the existing suite stays green

## Assumptions

- No data-model elements beyond the requirements: the v2 export adds `scope` and per-stage `elapsed_hours` (FR4.1 and requirements assumption A2).

## Steps

Zero-Unit express work: one implementation iteration; code goes to `aidlc-stage-credits/`. Methodology: test-after (implement a layer, then write and run its tests). Test runner: `node --test` (existing), unit-scoped command recorded in `unit-test-instructions.md`.

- [x] Step 1 (Skeleton): confirm structure; add `aidlc-stage-credits/src/rates.mjs` (empty exports) — no new dependencies (NFR4). Traces: NFR4.
- [x] Step 2 (Runner): verify `node --test` runs the 56 existing tests green before any change and record the exact scoped commands. Traces: NFR1, NFR3.
- [x] Step 3 (Rates data, implement): in `rates.mjs`, built-in default table for scopes `poc`, `refactor`, `express`, `default`, covering all 33 stages (values from Appendix A of `requirements.md`) plus a per-scope `default`. Traces: FR1.3, FR1.4, A4.
- [x] Step 4 (Rates data, tests): test that each built-in scope has a value for every stage of the stage graph and the three bootstrap stages are 0. Traces: FR1.3, FR1.4.
- [x] Step 5 (Rates loading and resolution, implement): `loadRates({projectDir, ratesFile})`: `--rates-file` replaces everything, else `aidlc/stage-credits-rates.json` replaces the built-ins, else built-ins; strict validation (JSON, shape `{ "<scope>": { "default": n, "stages": { "<slug>": n } } }`, numbers of zero or more) with errors naming file, scope and stage; `resolveHours(rates, scope, stage)` with the FR2.3 fallback chain and a `noRate` flag. Traces: FR1.1, FR1.2, FR1.5, FR2.2, FR2.3.
- [x] Step 6 (Rates, tests): project file replaces built-ins; `--rates-file` replaces project file; missing file, bad JSON, negative value and wrong shape are refused; fallback chain stage, scope default, `default` scope, `no rate`. Traces: FR1.1, FR1.2, FR1.5, FR2.2, FR2.3.
- [x] Step 7 (Intent scope, implement): `listIntents` returns each intent's `scope` from `intents.json`; a missing scope reads as `default`. Traces: FR2.1, FR2.4.
- [x] Step 8 (Intent scope, tests): scope read from `intents.json`; missing scope becomes `default`. Traces: FR2.1, FR2.4.
- [x] Step 9 (Hours calculation, implement): per-stage elapsed hours from the stage windows (open windows end at the audit's last timestamp), manual hours from `resolveHours`, hours saved = manual − elapsed per stage and summed per intent and total; marks stages with `no rate`. Traces: FR3.2, FR3.4, FR3.5.
- [x] Step 10 (Hours calculation, tests): saved = manual − elapsed; negative values are kept; `no rate` flagged; open window ends at last audit timestamp. Traces: FR3.2, FR3.4, FR3.5.
- [x] Step 11 (Report, implement): in `formatIntentsReport`, add manual, actual and saved hour columns with per-intent subtotal and total, a headline line above the table, and the `no rate` marking and note. Traces: FR3.1, FR3.3, FR3.4.
- [x] Step 12 (Report, tests): headline is the first line; subtotals and total sum the stage figures; credit figures are identical to today's (NFR1); output is byte-identical across two runs (NFR2). Updates the exact-layout assertions in `intents.test.mjs`. Traces: FR3.1, FR3.3, NFR1, NFR2.
- [x] Step 13 (Export v2, implement): `FORMAT_VERSION` 2; `buildExport` adds `scope` and per-stage `elapsed_hours`; CSV gets the added fields with a header naming them; `parseExport` and `csvToExport` read v1 and v2; `exportProblem` still refuses versions above 2. `export` prints the headline and hours for the exported intent. Traces: FR4.1, FR4.2, FR4.3, FR4.4.
- [x] Step 14 (Export v2, tests): v2 JSON and CSV round trip; a v1 file still parses; version 3 is refused; key order and CSV rows are deterministic (updates the BR3.4 and `format_version: 2 "newer"` tests). Traces: FR4.1, FR4.2, FR4.3, NFR2.
- [x] Step 15 (Combine, implement): `runCombine` computes manual hours from the rates in effect and each v2 export's scope; hours saved from exports' elapsed hours; v1 files get blank hours, are left out of the hours figures, and the report says how many were left out; newest-export-wins unchanged. Traces: FR5.1, FR5.2, FR5.3, FR5.4.
- [x] Step 16 (Combine, tests): v2 only, v1 only and mixed runs; blank hours and the "left out" note for v1; different `--rates-file` changes the manual hours but not the credits. Traces: FR5.1 to FR5.4.
- [x] Step 17 (CLI, implement and test): `--rates-file <path>` accepted by `report`, `export` and `combine` (combine currently rejects any `--` option; keep that for other options); `USAGE` updated; tests for the flag and the refusal messages. Traces: FR6.1, FR2.2.
- [x] Step 18 (Version and docs): bump `package.json` (and the version asserted in `cli.test.mjs`) to 1.3.0; document the rates file, built-in defaults, the hours-saved definition, `--rates-file` and export v2 in `README.md` and `SKILL.md`. Traces: FR6.1, FR6.2.
- [x] Step 19 (Full run): run the whole suite (`node --test "aidlc-stage-credits/test/*.test.mjs"`) and `npm pack --dry-run`; every requirement FR1 to FR6 has a test. Traces: NFR3.

## Requirement to step traceability

| Requirement | Steps |
|---|---|
| FR1.1 to FR1.5 | 3, 4, 5, 6 |
| FR2.1 to FR2.4 | 5, 6, 7, 8, 17 |
| FR3.1 to FR3.5 | 9 to 12 |
| FR4.1 to FR4.4 | 13, 14 |
| FR5.1 to FR5.4 | 15, 16 |
| FR6.1, FR6.2 | 17, 18 |
| NFR1 | 2, 12 |
| NFR2 | 12, 14 |
| NFR3 | 2, 19 |
| NFR4 | 1 |
| NFR5 | 3 (hours only, no names or credits in the rates file) |

## Files outside the build that the person owns

`aidlc-stage-credits/README.md` and `aidlc-stage-credits/SKILL.md` were in the project before this work; Step 18 changes them because the requirements ask for the new options to be documented (FR6.1). The root `README.md`, `LICENSE`, `OUTCOMES.md`, `AGENTS.md` and `.gitignore` are not touched.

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
  "input_sha256": "sha256:93cc30bfac56d027325cddc54558e948a7b3c5795d8b95fdf54be9cef18eb687",
  "contract_sha256": "sha256:55ed9576f1182de0615d887392d7d201fa1b6dc3599767f7260b15939c91944b"
}
```

# Code Generation Plan: calibrate the COCOMO estimate

## Summary

- Builds: a COCOMO correction factor (`cocomo.factor` and per-scope `cocomo.factors`), a `cocomo.lines` setting (`gross` or `net`), and a new `calibrate` command that fits one factor per scope to the manual hours and writes it only with `--yes`. The calibration also shows in the explanation block.
- Touches: `aidlc-stage-credits/src/` (`cocomo.mjs`, `changes.mjs`, `intents.mjs`, `actions.mjs`, `cli.mjs`, `explain.mjs`, `rates.mjs`, `project.mjs`), `test/` (new `calibrate.test.mjs`; additions to `cocomo.test.mjs` and `explain.test.mjs`), `package.json` (1.11.0), `README.md`, `SKILL.md`, the root `README.md`
- Tests: about 18 new unit tests (at least one per requirement); the existing suite stays green

## Design

- **`cocomo.mjs`:**
  - `parseCocomo` accepts `factor` (a number above zero), `factors` (an object of scope to a number above zero) and `lines` (`gross` or `net`). Errors use the existing message shape, for example `Rates file <label>: cocomo.factors.<scope> must be a number above zero.`.
  - The parsed settings carry `factor`, `factors` and `lines`. The defaults are no factor, no factors and `gross`.
  - New `factorFor(settings, scope)` returns `factors[scope]`, else `factor`, else 1.
  - `cocomoHours` and `allocateCocomo` keep their meaning, as uncalibrated.
- **`intents.mjs` `computeHours`:**
  - multiplies the intent figure and each stage share by `factorFor(settings, intentScope)`;
  - keeps the uncalibrated figure on the row data for `calibrate` and the explanation.
  - With factor 1 the arithmetic is unchanged, so the output is byte-identical (NFR1).
- **`changes.mjs`:**
  - new `stageCodeLinesNet` (or a `mode` argument) implementing FR2.3 per intent: a later whole write of a file replaces its earlier whole-write count; an edit adds its added minus removed lines; a file's total is never below 0; appends add their lines; a file's lines go to the stage of its last write.
  - `stageSizes` picks gross or net from the settings.
  - The exclusions are unchanged.
- **`actions.mjs`:** a new `runCalibrate({startDir, sessionsRoot, ratesFile, yes})`:
  1. read exactly what `runReport` reads;
  2. compute hours with factor 1;
  3. group the intents with lines and `manual h` above zero by scope;
  4. work out each scope's factor = sum manual ÷ sum uncalibrated cocomo;
  5. print the table and the intents used, with a note for scopes resting on one or two intents;
  6. without `--yes`, end with what it would write and where;
  7. with `--yes`, read the rates file in effect (or start from `{}`), set `cocomo.factors` (keeping hand-set scopes that were not computed and every other key), and write atomically through a temporary file and a rename, reusing the `writeAdjustments` pattern in `project.mjs`;
  8. with nothing to calibrate, exit 1 (FR3.5).
- **`cli.mjs`:** parse `calibrate [--rates-file <path>] [--yes]` and add it to the usage text.
- **`explain.mjs`:** the settings add `lines: gross|net` and the factors per scope (or `factor 1 (not calibrated)`). The `cocomo h` definition adds the calibration sentence. Each per-intent row adds `(factor F, N lines/h)`. For `combine`, the block notes that exported figures may be calibrated differently per person.
- **`rates.mjs`:** no change of layering. The writer in `calibrate` needs the path of the file in effect, which comes from the existing `kind` and `source` values.

## Steps

Zero-Unit express work: one implementation iteration; code goes to `aidlc-stage-credits/`. Methodology: test-after. Test runner: `node --test` (existing). The commands are scoped in `unit-test-instructions.md`.

- [x] Step 1 (Skeleton): add `test/calibrate.test.mjs` and the `runCalibrate` export name; no new dependencies. Traces: NFR4.
- [x] Step 2 (Runner): run the existing suite green before any change. Keep the current `report`, `export` and `combine` output of this project as a baseline inside the project, for the byte-identical check. Traces: NFR1.
- [x] Step 3 (Settings, implement): `parseCocomo` gets `factor`, `factors` and `lines`, with validation; add `factorFor`. Traces: FR1.1, FR1.2, FR1.4, FR1.5, FR2.1.
- [x] Step 4 (Settings, tests): valid values parse; `factorFor` precedence (scope, then `factor`, then 1); each invalid value is refused with its message; layering is unchanged; a file holding only `cocomo` with factors keeps the built-in hours. Traces: FR1.1, FR1.2, FR1.4, FR1.5, FR2.1.
- [x] Step 5 (Applying the factor, implement): `computeHours` multiplies the figure and shares by the scope factor and keeps the uncalibrated figure; the export and the charts follow from the rows. Traces: FR1.3, FR4.1, FR4.4.
- [x] Step 6 (Applying the factor, tests): with a factor, stage shares, subtotal, TOTAL and the export's `cocomo_hours` are scaled; a scope without a factor is not; the headline and hours saved are unchanged; without factors the output equals the baseline. Traces: FR1.3, FR4.1, FR4.4, NFR1.
- [x] Step 7 (Net lines, implement): the net count of FR2.3 in `changes.mjs`, chosen in `stageSizes` by `lines`. Traces: FR2.2, FR2.3, FR2.4.
- [x] Step 8 (Net lines, tests): a file whole-written twice counts once; an edit counts added minus removed; a file's total is never below 0; appends count; lines go to the stage of the last write; the exclusions hold; `gross` is unchanged. Traces: FR2.2, FR2.3, FR2.4.
- [x] Step 9 (Calibrate, implement): `runCalibrate` and the CLI action, as in the design. Traces: FR3.1 to FR3.7, NFR5.
- [x] Step 10 (Calibrate, tests): run on a temporary project with intents in two scopes. Check:
  - the factor of each scope equals sum manual ÷ sum uncalibrated cocomo;
  - lines per hour are shown, and the few-intents note appears;
  - without `--yes` nothing is written;
  - `--yes` writes `cocomo.factors` and keeps the other keys and hand-set scopes;
  - a project without a rates file gets one with only `cocomo`, and the built-in hours stay in effect;
  - a rerun gives the same factors;
  - `--rates-file` writes that file;
  - nothing to calibrate gives exit 1 with no write;
  - a bad rates file fails as in `report`;
  - a failed write leaves the old file whole;
  - after `--yes`, `report` shows `cocomo h` equal to `manual h` in total per scope (within rounding).
  Traces: FR3.1 to FR3.7, NFR2, NFR5.
- [x] Step 11 (Explanation, implement): the additions of FR4.2 and FR4.3 in `explain.mjs`. Traces: FR4.2, FR4.3.
- [x] Step 12 (Explanation, tests): the line setting, the factors per scope or "not calibrated", the calibration sentence, and the per-intent factor and lines per hour; the `combine` note; the line budget. Update the 1.10.0 explanation tests only where their checked lines now carry the added text. Traces: FR4.2, FR4.3, NFR3.
- [x] Step 13 (Version and docs): `package.json` and the version in `cli.test.mjs` go to 1.11.0. Update the COCOMO sections of `README.md` and the root `README.md`, and the `SKILL.md` bullets, as FR5.1 and FR5.2 ask; add `calibrate` to the command tables and usage. Change only those sections. Traces: FR5.1, FR5.2, FR5.3.
- [x] Step 14 (Full run): run the whole suite and `npm pack --dry-run`. Check that `report`, `export` and `combine` on this project still equal the Step 2 baseline. Run `calibrate` without `--yes` on this project and read its factors (nothing is written), then run `calibrate --yes --rates-file` into a scratch copy of the rates file inside the project and check `report --rates-file` on it. Remove the scratch files. Do not change `aidlc/stage-credits-rates.json`. Traces: NFR1, NFR2, NFR5.

## Requirement to step traceability

| Requirement | Steps |
|---|---|
| FR1.1, FR1.2, FR1.4, FR1.5 | 3, 4 |
| FR1.3 | 5, 6 |
| FR2.1 | 3, 4 |
| FR2.2 to FR2.4 | 7, 8 |
| FR3.1 to FR3.7 | 9, 10 |
| FR4.1, FR4.4 | 5, 6 |
| FR4.2, FR4.3 | 11, 12 |
| FR5.1 to FR5.3 | 13 |
| NFR1 | 2, 6, 14 |
| NFR2 | 10, 14 |
| NFR3 | 12 |
| NFR4 | 1 |
| NFR5 | 9, 10, 14 |

## Files outside the build that the person owns

`aidlc-stage-credits/README.md`, `aidlc-stage-credits/SKILL.md` and the root `README.md` were in the project before this work. Step 13 changes them because FR5.1 and FR5.2 ask for it. The person's `aidlc/stage-credits-rates.json` is not written: the live check uses a scratch copy. `.gitignore`, `AGENTS.md`, `LICENSE`, `OUTCOMES.md`, `.github/`, `.kiro/`, `patrick.json` and `rep.html` are not touched.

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

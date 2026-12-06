# Code Generation Plan: update the built-in rate table

## Summary

- Builds: the eight new built-in hours for `code-generation` and `deployment-execution` in `express`, `poc`, `refactor` and `default`, with the test that pins them and the version bump
- Touches: `aidlc-stage-credits/src/rates.mjs` (the `TABLE`), `test/hours.test.mjs` (and any test that depends on the old values), `package.json`, `README.md`, `SKILL.md`
- Tests: one new test that pins the eight values and checks that nothing else changed, two pinned values updated, plus any fixture figure that depended on the old hours; the existing tests stay green

## Assumptions

- No data-model elements. Only constants in the built-in table change; the rates file format, the export format and every command are unchanged.
- The version goes to 1.7.1 (assumption A2 of the requirements, still for the person to confirm at approval).

## Steps

Zero-Unit bugfix-scope work: one implementation iteration; code goes to `aidlc-stage-credits/`. Methodology: test-after. Test runner: `node --test` (existing), commands scoped in `unit-test-instructions.md`.

- [x] Step 1 (Runner): run the existing suite green before any change and record the exact scoped commands. Traces: NFR3.
- [x] Step 2 (Table, implement): in `rates.mjs`, change the four `code-generation` values `[16, 8, 16, 24]` to `[89.6, 44.8, 89.6, 134.4]` and the four `deployment-execution` values `[2, 1, 2, 4]` to `[11.2, 5.6, 11.2, 22.4]` in `TABLE` (the columns express, poc, refactor, default). Nothing else in `rates.mjs` changes: the other 31 rows, `SCOPE_DEFAULTS` and the half and double rule stay. Traces: FR1.1, FR1.2, FR1.3, FR2.1, FR2.2.
- [x] Step 3 (Table, tests): run the whole suite and read every failure; update each test or fixture figure that depended on an old value to the new value, never weakening an assertion (the two pins in `hours.test.mjs`: `express` `code-generation` 16 becomes 89.6, and `express` large `code-generation` 32 becomes 179.2). Add one test that pins all eight new values and the four scope defaults, checks that the other 31 stages in each scope equal their old values, and checks one small and one large value (`express` `code-generation` 44.8 and 179.2). Add one check that a complexity level still follows point counts, not hours. Traces: FR1.1 to FR1.3, FR2.1, FR2.2, FR3.1, NFR1, NFR3.
- [x] Step 4 (Version and docs): bump `package.json` (and the version asserted in `cli.test.mjs`, if any) to 1.7.1; search `README.md`, `SKILL.md` and the root `README.md` for built-in hours stated with the old values (16, 8 or 24 next to `code-generation`; 2, 1 or 4 next to `deployment-execution`) and correct any built-in claim; add one sentence to the package README that the built-in hours for these two stages changed and that `combine` recomputes manual hours from the rates in effect, so combining gives the new hours for every export. Traces: FR3.2, FR3.3.
- [x] Step 5 (Full run): run the whole suite and `npm pack --dry-run`. Traces: NFR3, NFR4.

## Requirement to step traceability

| Requirement | Steps |
|---|---|
| FR1.1 to FR1.3 | 2, 3 |
| FR2.1, FR2.2 | 2, 3 |
| FR3.1 | 3 |
| FR3.2, FR3.3 | 4 |
| NFR1 | 3 |
| NFR2 | 3 |
| NFR3 | 1, 3, 5 |
| NFR4 | 5 |

## Files outside the build that the person owns

`aidlc-stage-credits/README.md` and `aidlc-stage-credits/SKILL.md` were in the project before this work; Step 4 changes them only where they state an old built-in hour or to add the one sentence the requirements ask for (FR3.2). The root `README.md`, `LICENSE`, `OUTCOMES.md`, `AGENTS.md` and `.gitignore` are not touched. The project rates file `aidlc/stage-credits-rates.json` is not touched.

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

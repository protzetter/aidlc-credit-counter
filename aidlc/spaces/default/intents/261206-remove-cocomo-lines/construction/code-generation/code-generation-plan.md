# Code Generation Plan: remove the `cocomo h` count lines

## Summary

- Builds: removal of the `cocomo h: <figure> over <n> of <m> stages` lines (the line under the table and the per-intent lines) from `report`, `export` and `combine`, with the tests and docs that mention them and the version bump
- Touches: `aidlc-stage-credits/src/intents.mjs` (`formatWithHours`, `cocomoCountLine`, the count fields of `computeHours`), `src/actions.mjs` (`reportText` and the combine output), `test/hours.test.mjs`, `test/actions.test.mjs`, `package.json`, `README.md`, `SKILL.md`, the root `README.md`
- Tests: the assertions that match the count line become checks that it is absent; one new regression checks that no `cocomo h:` line is printed by any of the three commands while the column, subtotal and total keep their figures; the existing tests stay green

## Steps

Zero-Unit bugfix-scope work: one implementation iteration; code goes to `aidlc-stage-credits/`. Methodology: test-after. Test runner: `node --test` (existing), commands scoped in `unit-test-instructions.md`.

- [x] Step 1 (Runner): run the existing suite green before any change and record the exact scoped commands. Traces: NFR3.
- [x] Step 2 (Remove, implement): in `intents.mjs`, delete `cocomoCountLine` and the two places in `formatWithHours` that print it (the line under the table and the per-intent lines), and the `of` count and `countLines` that only they used; keep the sums that the `cocomo h` column, the subtotal and the total need. Remove the `cocomoCount` and `stageCount` fields of the `computeHours` total (FR1.4) and keep `cocomo` (the sum). In `actions.mjs`, remove the import and the two uses of `cocomoCountLine` (the export screen summary in `reportText` and the combine output) and the counters only they used (`cocomoN`, `cocomoOf`; keep `cocomoSum` if the combine table still uses it). Nothing else printed or exported changes. Traces: FR1.1 to FR1.4, FR2.1 to FR2.3.
- [x] Step 3 (Remove, tests): update the assertions that match the count line (`actions.test.mjs` and `hours.test.mjs`, including the ones that import `cocomoCountLine`, and the direct checks of `cocomoCount` and `stageCount`) so they check the figure from the column, the subtotal row or the total `cocomo` sum, and that no `cocomo h:` line is printed; no test is removed without a replacement that checks the same figure. Add one regression test: `report`, `export` and `combine` print no line that matches `^\s*(\S+: )?cocomo h:` for a single intent and for several, while the column, `n/a`, the subtotal and the total show the same figures as before. Traces: FR1.1 to FR1.3, FR2.1, FR2.3, FR3.1, NFR1, NFR2.
- [x] Step 4 (Version and docs): bump `package.json` (and the version asserted in `cli.test.mjs`) to 1.7.2; remove the description of the count line from `aidlc-stage-credits/README.md`, `aidlc-stage-credits/SKILL.md` and the root `README.md`, and say there that the `cocomo h` figure is on the subtotal and total rows and covers the stages that wrote lines (the others show `n/a`). Traces: FR3.2, FR3.3.
- [x] Step 5 (Full run): run the whole suite and `npm pack --dry-run`. Traces: NFR3, NFR4.

## Requirement to step traceability

| Requirement | Steps |
|---|---|
| FR1.1 to FR1.3 | 2, 3 |
| FR1.4 | 2, 3 |
| FR2.1 to FR2.3 | 2, 3 |
| FR3.1 | 3 |
| FR3.2, FR3.3 | 4 |
| NFR1, NFR2 | 3 |
| NFR3 | 1, 3, 5 |
| NFR4 | 5 |

## Files outside the build that the person owns

`aidlc-stage-credits/README.md`, `aidlc-stage-credits/SKILL.md` and the root `README.md` were in the project before this work; Step 4 changes them only where they describe the count line (FR3.2). `LICENSE`, `OUTCOMES.md`, `AGENTS.md` and `.gitignore` are not touched. The project rates file `aidlc/stage-credits-rates.json` and the other untracked data files are not touched.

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

# Build and Test Summary: COCOMO calibration (1.11.0)

## Build status

The build succeeded. `npm pack --dry-run` gives 1.11.0 with 19 files, and there are no dependencies.

## Test types

- Unit tests: `node --test`. The scoped command ran 155 tests and the full suite 224, all passing.
- Live checks on this project's own records, against the released 1.10.0 code and on a scratch copy of the rates file.
- No integration, performance or security instruction files (Minimal strategy, express scope).

## Coverage expectations

No coverage floor applies (express, Minimal). The obligations are one test per requirement, a happy-path test per component, and the existing suite staying green.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-STRATEGY-1 | Testing Contract | One test per requirement | every FR group and NFR is tested or checked live | `cross-unit-traceability.md` | build-and-test | Met |
| TC-STRATEGY-2 | Testing Contract | Happy path per component | `calibrate`, net lines and settings each have one | `calibrate.test.mjs`, `cocomo.test.mjs` | build-and-test | Met |
| TC-FLOOR-1 | Testing Contract | The existing suite stays green | 224 of 224; one expectation updated for the new `tool` field | `test-results.md` | build-and-test | Met |
| NFR1 | `requirements.md` | Unchanged without the new settings | `report` and `combine` text identical to 1.10.0 | live checks | build-and-test | Met |
| NFR2 | `requirements.md` | Same input, same factors | rerun identical | live check | build-and-test | Met |
| NFR3 | `requirements.md` | Tests per requirement | yes | test files | build-and-test | Met |
| NFR4 | `requirements.md` | Zero dependencies, Node 22 | yes | `npm pack` | build-and-test | Met |
| NFR5 | `requirements.md` | Writes only with `--yes`, only the file in effect | preview wrote nothing; `--yes` wrote only the scratch file given | hash checks | build-and-test | Met |
| CI | Testing Contract | No CI obligation in express | N/A | The plan runs no CI Pipeline | n/a | N/A |

## Readiness

The work is build-ready, test-ready and deployment-ready.

## Known limitations

- **Thin scopes:** the `bugfix` and `refactor` factors rest on two intents and one intent, and the tool says so. The bugfix factor, 6.58 gross or 13.3 net, would make COCOMO much larger on bugfix intents.
- **The factor moves as intents are added:** intents still in progress count (A1). The express factor went from 0.238 to 0.243 during this build.
- **Uncommitted page changes:** `src/html.mjs` and `test/html.test.mjs` carry changes from 15:22 that are not part of this work. Whether they go into the release is asked at Deployment Execution.

## Sources

- `code-generation-plan`: `construction/code-generation/code-generation-plan.md`
- `unit-test-instructions`: `construction/code-generation/unit-test-instructions.md`
- `code-summary`: `construction/code-generation/code-summary.md`
- `requirements.md` (FR1 to FR5, NFR1 to NFR5)

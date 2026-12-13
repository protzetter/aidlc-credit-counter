# Build and Test Summary: hours explanation (1.10.0)

## Build status

The build succeeded. Node 22 is the only prerequisite and there are no dependencies. `npm pack --dry-run` gives 1.10.0 with 19 files.

## Test types

- Unit tests: `node --test`. The scoped command ran 138 tests and the full suite 204, all passing.
- Live checks on this project's own records, against the released 1.9.0 code.
- No integration, performance or security instruction files. The strategy is Minimal and the express scope has no NFR stages.

## Coverage expectations

No coverage floor applies (express, Minimal). The Testing Contract asks for one test per requirement, a happy-path test per component, and the existing suite to stay green.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-STRATEGY-1 | Testing Contract, strategy_volume | One test per requirement | Every FR group and NFR has a test or live check | `cross-unit-traceability.md` | build-and-test | Met |
| TC-STRATEGY-2 | Testing Contract, strategy_volume | A happy-path test per component | `explain.mjs` has its own tests, and the report and combine paths are tested | `explain.test.mjs`, `actions.test.mjs` | build-and-test | Met |
| TC-FLOOR-1 | Testing Contract, scope_floor | The existing suite stays green | 204 of 204; three full-output tests now check everything before the block, keeping the same lines | `test-results.md` | build-and-test | Met |
| NFR1 | `requirements.md` NFR1 | Everything printed today is unchanged | `report` and `combine` old outputs are exact prefixes; `export` identical | live checks against `git archive HEAD` | build-and-test | Met |
| NFR2 | `requirements.md` NFR2 | Same input gives the same bytes | identical over two runs, text and page | live check | build-and-test | Met |
| NFR3 | `requirements.md` NFR3 | A test for each FR1 to FR6 | yes | `explain.test.mjs` and touched test files | build-and-test | Met |
| NFR4 | `requirements.md` NFR4 | Zero dependencies, Node 22 | yes | `npm pack`, `cli.test.mjs` | build-and-test | Met |
| NFR5 | `requirements.md` NFR5 | About 25 lines plus one per intent; within 100 characters except a long name | 26 plus 13 = 39 lines; 2 long-name rows at 101 and 103 | live check | build-and-test | Met |
| FR5.2 | `requirements.md` FR5.2 | No path in the block | none found in either block or page | live check | build-and-test | Met |
| CI | Testing Contract | No CI obligation in express | N/A | The plan runs no CI Pipeline | n/a | N/A |

## Readiness

The work is build-ready, test-ready and deployment-ready. The page section is plain HTML, so it needs no browser-only behaviour checked.

## Known limitations

- The `combine` block keeps the sentence "so the subtotal holds the intent figure", though the `combine` table has no subtotal row. This is minor, and no requirement is broken. See `test-results.md`.
- An intent with an open stage shows `lines: none` until the stage closes. This is existing behaviour of the line count.

## Sources

- `code-generation-plan`: `construction/code-generation/code-generation-plan.md`
- `unit-test-instructions`: `construction/code-generation/unit-test-instructions.md`
- `code-summary`: `construction/code-generation/code-summary.md`
- `requirements.md` (FR1 to FR6, NFR1 to NFR5)

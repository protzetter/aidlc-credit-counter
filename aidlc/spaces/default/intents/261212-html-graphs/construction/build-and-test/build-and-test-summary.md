# Build and Test Summary: graphs on the HTML pages (1.9.0)

## Build status

The build succeeded. Node 22 is the only prerequisite and there are no dependencies. `npm pack --dry-run` gives 1.9.0 with 18 files.

## Test types

- Unit tests: `node --test`, 185 tests, all passing. This stage added the FR7.1 docs test.
- Live checks on this project's own records: time, size, determinism, the text compared with 1.8.0, and a scan for outside references.
- No separate integration, performance or security instruction files were written. The test strategy is Minimal, and the express scope has no NFR stages.

## Coverage expectations

No coverage floor applies (express, Minimal). The Testing Contract asks for one test per requirement, a happy-path test per component, and the existing suite to stay green.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-STRATEGY-1 | `code-generation-plan.md` Testing Contract, strategy_volume | One verifiable test per requirement | Every FR group FR1 to FR7 and every NFR has a test or live check | `cross-unit-traceability.md`; `test-results.md` | build-and-test | Met |
| TC-STRATEGY-2 | Testing Contract, strategy_volume | A happy-path unit test per component | `charts.mjs`, the report page, the combine page and the docs each have one | `charts.test.mjs`, `html.test.mjs` | build-and-test | Met |
| TC-FLOOR-1 | Testing Contract, scope_floor | The existing suite stays green | 185 of 185 pass; only the 1.8.0 page tests were replaced, as NFR4 allows | `test-results.md` | build-and-test | Met |
| NFR1 | `requirements.md` NFR1 | Text output unchanged | Byte-identical to 1.8.0 | `cmp` against a `git archive HEAD` run | build-and-test | Met |
| NFR2 | `requirements.md` NFR2 | Same input gives the same bytes | Two runs identical | `cmp`; `charts.test.mjs` determinism test | build-and-test | Met |
| NFR3 | `requirements.md` NFR3 | No network request | 0 `<link`, `<img`, `http`, `<iframe`, `@import`, `url(`; the script has no fetch or XHR | page scan; `charts.test.mjs` script-content test | build-and-test | Met |
| NFR4 | `requirements.md` NFR4 | A test for each FR1 to FR7 | Yes; FR7.1 was added here | `html.test.mjs` | build-and-test | Met |
| NFR5 | `requirements.md` NFR5 | Zero dependencies, Node 22 | None; `engines.node >=22` | `npm pack`; `cli.test.mjs` | build-and-test | Met |
| NFR6 | `requirements.md` NFR6 | Page for all intents in under 1 s and at most a few hundred kB | 0.234 s, 118 kB | live check | build-and-test | Met |
| NFR7 | `requirements.md` NFR7 | Small, plain script: no eval, no inline handlers | 0 `on...=`, 1 script, no eval or storage | `charts.test.mjs`; page scan | build-and-test | Met |
| FR4.3-BROWSER | `requirements.md` FR4.3/FR4.4 | Legend buttons hide or show and rescale in a browser | Works in Node with a fake DOM; not run in a real browser engine | `charts.test.mjs` legend test (Node `vm`) | build-and-test | Unverified (browser only) |
| CI | Testing Contract | No CI obligation in express | N/A | The plan runs no CI Pipeline | n/a | N/A |

## Readiness

- Build-ready: yes.
- Test-ready: yes. Every command passed, and every non-browser target is Met.
- Deployment-ready: yes, with one caveat. The legend behaviour was checked only in Node with a fake DOM, not in a real browser. Opening a generated page in a browser once before or after the release would close that gap.

## Known limitations

- The legend script and the page layout have not been seen in a real browser engine.
- The code-generation traceability names `SKILL.md` as the target for FR7.2 (the version). The version is in `package.json`, which is tested. Only the target name is imprecise.

## Sources

- `code-generation-plan`: `construction/code-generation/code-generation-plan.md` (steps and Testing Contract)
- `unit-test-instructions`: `construction/code-generation/unit-test-instructions.md` (the suite command)
- `code-summary`: `construction/code-generation/code-summary.md` (what was built, and the live check from Code Generation)
- `requirements.md` (NFR1 to NFR7)

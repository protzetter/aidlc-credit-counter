# Build and Test Summary

## Status

Build: success (`npm pack --dry-run`, version 1.7.1, 16 files). Tests: 169 of 169 pass (167 existing, 2 new). The eight new built-in values and the half and double levels were read directly from the built-in table.

## Test type inventory

Unit tests only (Minimal strategy, bugfix floor met by the regression that pins the eight values). No integration, performance or security instruction files were generated.

## Coverage expectations

No line-coverage floor applies to the bugfix scope; no coverage tool is configured. Every requirement FR1 to FR3 and NFR1 to NFR4 has at least one test or checked file.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1 | Testing Contract | existing suite stays green | 167 of 167 earlier tests pass | test-results.md | build-and-test | Met |
| T2 | Testing Contract (bugfix floor) | targeted regression | new test pins the eight values | test-results.md | build-and-test | Met |
| T3 | FR1.1, FR1.2 | the eight new built-in values | as given | test-results.md | build-and-test | Met |
| T4 | FR1.3 | the other stages and scope defaults unchanged | compared by the new test | test-results.md | build-and-test | Met |
| T5 | FR2.1 | small and large half and double | 44.8 and 179.2 | test-results.md | build-and-test | Met |
| T6 | NFR4 | no dependencies, Node 22+ | none | npm pack output | build-and-test | Met |
| T7 | Testing Contract CI obligation | n/a | plan runs no CI Pipeline | aidlc-state.md | n/a | N/A |

## Readiness

Build-ready: yes. Test-ready: yes. Deployment-ready: yes for the stated requirements, with the findings in `test-results.md` for the person to decide (reports shift once released; no effect in this project because of the project rates file).

## Known limitations

- The built-in hours change the default figures for everyone without a rates file; the new values are the person's estimates.
- The regression test holds a second copy of the unchanged values.
- Tests ran on macOS only.

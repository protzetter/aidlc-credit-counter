# Build and Test Summary

## Status

Build: success (`npm pack --dry-run`, version 1.7.2, 16 files). Tests: 170 of 170 pass (169 existing, 1 new). Live `report` and `export` on this project print no `cocomo h:` line; the column and the total still show the figure, and the export file still carries `cocomo_hours`.

## Test type inventory

Unit tests only (Minimal strategy, bugfix floor met by the regression test). No integration, performance or security instruction files were generated.

## Coverage expectations

No line-coverage floor applies to the bugfix scope; no coverage tool is configured. Every requirement FR1 to FR3 and NFR1 to NFR4 has at least one test or checked file.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1 | Testing Contract | existing suite stays green | 169 of 169 earlier tests pass | test-results.md | build-and-test | Met |
| T2 | Testing Contract (bugfix floor) | targeted regression | new test fails if a count line returns | test-results.md | build-and-test | Met |
| T3 | FR1.1 to FR1.3 | no count line in the three commands | 0 matches live; test passes | test-results.md | build-and-test | Met |
| T4 | FR2.1, FR2.2 | everything else unchanged | figures checked on the rows; `cocomo_hours` kept | test-results.md | build-and-test | Met |
| T5 | NFR4 | no dependencies, Node 22+ | none | npm pack output | build-and-test | Met |
| T6 | Testing Contract CI obligation | n/a | plan runs no CI Pipeline | aidlc-state.md | n/a | N/A |

## Readiness

Build-ready: yes. Test-ready: yes. Deployment-ready: yes for the stated requirements, with the findings in `test-results.md` for the person to decide (the export screen no longer shows the figure; no on-screen count of covered stages).

## Known limitations

- The export screen summary shows no `cocomo h` figure; the file has it.
- Nothing on screen says how many stages a `cocomo h` figure covers.
- Two stale test comments mention a count line.
- Tests ran on macOS only.

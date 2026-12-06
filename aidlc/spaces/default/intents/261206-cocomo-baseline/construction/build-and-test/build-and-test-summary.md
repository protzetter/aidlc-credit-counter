# Build and Test Summary

## Status

Build: success (`npm pack --dry-run`, version 1.7.0, 16 files; the figure is computed once per intent and split by share of lines). Tests: 167 of 167 pass (138 existing, 29 new). Live `report` and `export` on this project: exit 0, `cocomo h` column and count line shown, export format 5 holds hours only.

## Test type inventory

Unit tests only (Minimal strategy). No integration, performance or security instruction files were generated.

## Coverage expectations

No line-coverage floor applies to the express scope; no coverage tool is configured. Every requirement FR1 to FR7 and NFR1 to NFR6 has at least one test or a file that meets it.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1 | Testing Contract | existing suite stays green | 138 of 138 earlier tests pass | test-results.md | build-and-test | Met |
| T2 | Testing Contract | one test per requirement | covered | cross-unit-traceability.md | build-and-test | Met |
| T3 | NFR1 | existing figures unchanged | unchanged | test-results.md | build-and-test | Met |
| T4 | NFR2 | byte-identical output | passes | test-results.md | build-and-test | Met |
| T5 | NFR4 | no dependencies, Node 22+ | none | npm pack output | build-and-test | Met |
| T6 | NFR5 | export holds hours only | passes | test-results.md | build-and-test | Met |
| T7 | NFR6 | nominal values and worked example pinned | passes | test-results.md | build-and-test | Met |
| T8 | Testing Contract CI obligation | n/a | plan runs no CI Pipeline | aidlc-state.md | n/a | N/A |

## Readiness

Build-ready: yes. Test-ready: yes. Deployment-ready: yes for the stated requirements, with the findings in `test-results.md` for the person to decide (value tables unchecked against the model manual; `cocomo h` far above `manual h` on this project, even computed once per intent).

## Known limitations

- Only the nominal values and one worked example are pinned; a wrong published value at another rating would pass the tests.
- COCOMO II was calibrated for about 2 KLOC and up; the size counts every line written in a stage window (tests, documentation and whole-file rewrites included), so `cocomo h` is often many times `manual h`.
- A stage window left open for days counts unrelated writes made in it.
- An intent still running changes as files are written; every stage's share moves when any stage writes more lines.
- Tests ran on macOS only.

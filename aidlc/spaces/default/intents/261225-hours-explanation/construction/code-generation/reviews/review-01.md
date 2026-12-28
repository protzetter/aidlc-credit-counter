## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-28T10:06:50Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc-stage-credits/README.md > the calibration paragraph that quotes `cocomo: 101.02 h (factor 0.320, 7.2 lines/h)` | The README still shows the old per-intent line with a bare `h` unit and `lines/h`. The block now prints `COCOMO hours: 101.02 ... (factor 0.320, 7.2 lines per hour)`, so the docs contradict the output and the "never `h`" claim two sections above. | Change the quoted example to the new wording (`COCOMO hours: 101.02 (factor 0.320, 7.2 lines per hour)`). | New |
| R-02 | Minor | aidlc-stage-credits/src/explain.mjs > `workedExample` (called with all `stageRows`) versus plan decision D1 | D1 says to use the first intent in the report and, within it, the first stage with manual hours above 0 and an actual time. The code scans all rows in order, so when the first intent has no qualifying stage it takes a later intent's stage. This is arguably a better example, but it differs from D1 and from the test name that pins "the first stage". `report` and `combine` rows are ordered by intent, so the common case matches. | Either restrict the search to the first intent as D1 states, or amend D1 and the `FR3 regression` test to say "the first intent that has a qualifying stage". | New |
| R-03 | Minor | repository root > untracked `dashboard.html` (27 Dec 17:36, 374 KB) | A generated dashboard page from the end-to-end check (code-summary.md names it) is left untracked at the workspace root. Plan step 12 says to delete test copies. `rep.html` and `patrick.json` are older and look unrelated to this stage. | Delete `dashboard.html`, or add it to `.gitignore` if it is meant to stay. | New |
| R-04 | Minor | aidlc-stage-credits/test/explain.test.mjs > former test "FR5.1/NFR2/NFR5" (line budget `<= 26 + rows`) | The old cap on the number of block lines was dropped without a replacement. The block is now about 150 lines, so the old number no longer applies. The width limit and the same-bytes check are kept, so nothing the requirements demand is unguarded. | Optional: pin a generous upper line count so that unplanned growth of the block shows up in tests. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npm test --prefix aidlc-stage-credits --silent` | `# tests 267`, `# pass 267`, `# fail 0`, `# cancelled 0`, `# skipped 0` | Matches the expected 267 (247 existing plus 20 new). Suite is green. |
| `aidlc-stage-credits.mjs report` against this project | 0 lines over 100 characters in the block. Worked example is `261122-stage-credit-counter`, `intent-capture`, 1.00 hours manual and 0.10 hours actual. All labels are written in words. | Confirms NFR3 and FR1 on real data. The main table above the block is not limited, as D2 says. |
| grep for `adj`, `[0-9] h` and `cocomo h` across src, bin, dashboard/src, `docs/estimation_user_manual.md` and the root README | No hits in code, bin, dashboard source or those docs. The only hits are in `aidlc-stage-credits/README.md` (the Minor finding above and a deliberate history note about 1.7.2). | No leftover `h` unit or `adj` label in code. |
| required-sections, traceability sensors | Not run by me, because I have no sensor runner. I read `traceability.json`: its `upstream_ids` and `coverage` agree, and every `OK` row names a target file that exists. | Left to the engine's gate run. |

### Summary

The implementation matches plan steps 1 to 13 and decisions D1 to D9. I checked each point you listed:

- **Calculations and formats:** no calculation, rate value, export format 5 field, file key or CLI option changed. `src/rates.mjs` only gains the pure `builtInCounts` and `hoursTable`, which reuse `resolveHours`.
- **Counts and paths:** the stage and scope counts are computed from `STAGES` and `BUILT_IN_RATES`. The `--rates-file` path is never printed, and a test pins this.
- **Escaping and widths:** every name placed in HTML goes through `escapeHtml`, and text lines wrap at 100 characters.
- **Existing tests:** the changed pins keep their meaning. The `cocomo h:` guards became `COCOMO hours:` guards, and the old "no `.json` in the output" guard now allows only the fixed project file name, as D7 states. The suite shows no weakened assertion.
- **Dashboard bundle:** `dist/` contains the new wording, and the frame rule has its own test. I did not rebuild `dist/`, because writing build output outside the review file was not allowed, so a byte-for-byte match with the source is unconfirmed.

The four findings are minor: one stale README example, a small deviation from D1, a leftover generated file and a dropped line-count cap. None blocks approval.

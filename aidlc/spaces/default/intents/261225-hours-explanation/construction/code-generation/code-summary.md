# Code Summary: a clearer "How the hours are worked out" block

## Files
Created (under `aidlc-stage-credits/`):
- `src/labels.mjs`: frozen `LABELS` (every visible hours word) and `hoursText(n)` (FR1)
- `test/rate-table.test.mjs`: 7 tests for `hoursTable` and `builtInCounts` (FR5.1, FR5.3, FR5.4)

Modified (under `aidlc-stage-credits/` unless noted):
- `src/rates.mjs`: `builtInCounts()`, `hoursTable(rates, scope)` with `fromDefault`, `zeroStages`, `noRateStages`
- `src/explain.mjs`: rewritten block with five parts, `workedExample`, wrap at 100, escaped HTML table with caption and scoped headers
- `src/intents.mjs`, `src/actions.mjs`, `src/charts.mjs`, `src/html.mjs`: words from `LABELS`; callers pass rates, source, kind and each intent's scope; `pre` CSS for the JSON example
- `dashboard/src/Explanation.jsx`, `Header.jsx`, `IntentDetail.jsx`, `model.js`, `styles.css`: new words, frame and wrapping for the table and code block; `dashboard/dist/app.js` and `app.css` rebuilt (the committed bundle equals a fresh build)
- Tests: `test/actions.test.mjs`, `calibrate.test.mjs`, `charts.test.mjs`, `cli.test.mjs`, `explain.test.mjs`, `hours.test.mjs`, `html.test.mjs`, `dashboard/test/model.test.mjs`
- Docs: `README.md`, `aidlc-stage-credits/README.md`, `aidlc-stage-credits/SKILL.md`, `docs/estimation_user_manual.md` (new section 5.5; the version line is unchanged)
- Plan file: boxes ticked

## Key decisions
- D1 to D9 of the plan as written. The worked example needs manual hours above 0 and an actual time above 0 and no `no rate`.
- The `--rates-file` path is never printed; the block names the fixed project file.
- Counts ("33 stages in 4 scopes") come from `builtInCounts()`.
- `^` marks a figure that comes from a default; `(used)` marks the level columns in use.
- The package version is not bumped (release step).

## Tests
- New or rewritten: `rate-table` 7, regressions FR1, FR3 (two), FR5 (two), FR6, FR8 and NFR1 in `explain.test.mjs`, and a callers test in `actions.test.mjs`.
- Full package run: 266 pass, 0 fail (247 before this work).
- Not executed: none. The browser checks (screenshots) are manual and listed below.

## Changed pinned test strings
`test/actions.test.mjs`
- `/adj manual h +cocomo h +adj saved h/` to `/adjusted manual hours +COCOMO hours +adjusted saved hours/` (3 places)
- `/Adjusted: .* h saved \(manual /` to `/Adjusted: .* hours saved \(manual /`
- `Adjusted: 28.00 h saved (manual 30.00 h)` to `Adjusted: 28.00 hours saved (manual 30.00 hours)`
- `/Adjusted: -?\d+\.\d\d h saved/` to `... hours saved/`
- guards `/^\s*(\S+: )?cocomo h:/m` to `/^\s*(\S+: )?COCOMO hours:/m` (about 10 places, the `.filter` one too)
- whole-output equality for the report and combine tables: headline `... 11.83 h (manual 12.00 h minus actual 0.17 h ...` to `hours`; the headings `manual h  actual h  saved h  adj manual h  cocomo h  adj saved h` to the words, and all dashed rules and number columns re-padded; same for the combine table and its `Adjusted: 0.25 h saved (manual 2.25 h)`
`test/calibrate.test.mjs`
- `/lines\/h|Calibration|calibration factor/` to `/lines per hour|Calibration|calibration factor/`
- `multiplied by the scope's calibration factor` to `/x the\s+scope's\s+calibration\s+factor/` (the formula line now wraps; wording follows the new block)
- `cocomo: [\d.]+ h \(factor 0.500, [\d.]+ lines/h\)` to `COCOMO hours: [\d.]+ \(factor 0.500, [\d.]+ lines per hour\)` on text joined from wrapped lines (also for `i-2`)
`test/charts.test.mjs`
- series labels `actual h`, `cocomo h`, `saved h` to `actual hours`, `COCOMO hours`, `saved hours`; `unit: 'h'` to `'hours'`
- titles `one, cocomo h: 20.00 h` to `one, COCOMO hours: 20.00 hours`; `two, cocomo h` guard to `two, COCOMO hours`; timeline `1.00 h` to `1.00 hours`
`test/cli.test.mjs`
- `/adj manual h/` to `/adjusted manual hours/`
- heading regex to `intent +stage +credits +manual hours +actual hours +saved hours +adjusted manual hours +COCOMO hours +adjusted saved hours`
- `Adjusted: ... h saved \(manual ... h\)` to `hours`; `Estimated hours saved: 3.00 h (manual 4.00 h minus actual 1.00 h` to `hours`; `saved: 9.00 h`, `saved: 6.00 h` (four places), `manual 4.00 h`, `manual 8.00 h`, `Estimated hours saved: 6.00 h` to `hours`; guard `cocomo h:` to `COCOMO hours:`
`test/html.test.mjs`
- timeline hover `0.17 h` to `0.17 hours`; hover `cocomo h: 12.50 h` to `COCOMO hours: 12.50 hours` (and the bob guard); `alpha: 2.00 h` and `beta: 2.00 h` to `hours`
`test/hours.test.mjs`
- in the same pattern as `actions.test.mjs` (headline, headings, guards)
`test/explain.test.mjs`
- rewritten for the new block: every `adj`, `cocomo h`, `manual h` and `lines/h` assertion now reads the new words; the heading and structure assertions follow the five parts of D4
`dashboard/test/model.test.mjs`
- `vs about 123 h by hand` to `vs about 123 hours by hand`; `'1,613.6 h'` to `'1,613.6 hours'`; the test title follows

## Deviations from the plan
- None in behaviour. Review of the earlier run found no defect: no stray `h` or `adj ` in `src/`, `bin/` or the dashboard source, no line over 100 characters in the block output, `dist/` equal to a fresh build.
- Dashboard screenshots: the page builds the explanation on load, so the copy under `.impeccable/shots/` opened the `<details>` and removed the sections above the area with a small script (deleted afterwards).

## What to check in a browser
- Open `dashboard.html`, open "How the hours are worked out" and read the five parts.
- At 390 px width the hours tables scroll sideways inside their frame. The caption of a table is as wide as the table, so on a narrow screen it is cut off at the frame's edge until you scroll the frame. Check that this is acceptable.
- Switch the light and dark themes and look at the table headers and the `^` notes.

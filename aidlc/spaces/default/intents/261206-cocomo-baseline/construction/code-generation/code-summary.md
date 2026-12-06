# Code Summary: COCOMO II baseline (`cocomo h`, aidlc-stage-credits 1.7.0)

## What was built

A third manual-hours figure, `cocomo h`, from the COCOMO II effort model, for stages that have a code size. `report` shows it beside `manual h` and `adj manual h`; the export (format v5) stores it per stage; `combine` shows it from the v5 files. Stages with no size show `n/a`. Nothing about `manual h`, `adj manual h` or the saved-hours figures changed.

## Files created (in `aidlc-stage-credits/`)

- `src/cocomo.mjs`: the published COCOMO II.2000 tables (5 scale factors, 17 effort multipliers, rating names `very_low` to `extra_high`, `null` where the model gives no value), `DEFAULT_COCOMO` (A 2.94, all nominal, 152 hours per person-month), `parseCocomo` (strict, names the file and the field) and `cocomoHours` (`PM = A x KLOC^B x product of multipliers`, `B = 0.91 + 0.01 x sum of scale factors`; no value for zero lines, never 0). No file access.
- `test/cocomo.test.mjs`: the model, the pinned values, the size and the rates-file cases.

## Files modified

- `src/rates.mjs`: `cocomo` is a reserved top-level key; `loadRates` returns the settings (the file's block or the defaults); a file holding only `cocomo` keeps the built-in hours rates.
- `src/changes.mjs`: stage size (lines added in the files written in a stage's windows; `aidlc`, `.kiro` and `.git` excluded; tests and docs counted).
- `src/intents.mjs`: `computeHours` takes the settings and sizes, rows carry `cocomo`, subtotals and the total sum the stages that have one and count them; the table gains the `cocomo h` column after `adj manual h`; `stageSizes` builds the sizes from the session file writes.
- `src/exportfile.mjs`: format v5 with `cocomo_hours` per stage (number or null), a CSV column, v1 to v4 still read, version 6 refused.
- `src/actions.mjs`: `report`, `export` and `combine` carry and print the figure and the count line; `combine` shows the stored value and never recomputes it.
- `package.json` (1.7.0), the package `README.md` (with the Appendix A value tables), `SKILL.md`, the root `README.md` (a new section only), and the `actions`, `hours`, `exportfile` and `cli` tests.

## Key decisions

- **Intent-level figure (changed after the first build, at your request):** COCOMO is run once per intent on the total lines of the stages that have lines, and a stage's `cocomo h` is its share, `intent figure x its lines / total lines`. `allocateCocomo` in `cocomo.mjs` does it; `computeHours` calls it once per intent. The report formatter, the export and `combine` needed no change: each stage row holds its share, so the subtotal is the intent figure, the total is the sum of the intent figures, and `combine` sums the stored values.
- The column sits directly after `adj manual h`, before `adj saved h`.
- Count line: `cocomo h: <figure> over <n> of <m> stages`, and with more than one intent an indented line per intent. A subtotal or total with no eligible stage shows `n/a`, not 0.
- `computeHours` takes a fifth argument `{settings, sizes}`.
- `loadRates` always returns `cocomo`. A v1 export's stages are not counted in the count line (it is left out of the hours figures as before).
- `export` gets the file writes through `collectRun`, which it already used.

## Test coverage

167 tests, all passing (138 before; 29 new: 25 for the first build and 4 for the intent-level figure). Every requirement FR1 to FR7 and NFR1 to NFR6 has a test or a file that meets it (see `traceability.json`). `npm pack --dry-run` builds 1.7.0 with 16 files.

## Tests written but not run

- The published value tables were written from the analyst's knowledge of COCOMO II.2000; only the nominal values and one worked example are pinned by tests. They have not been checked against the model manual (assumption A1).
- No Windows run.

## Deviations from the plan

Steps 17 to 19 were added to the plan after the first build, at your request (the intent-level figure); a plan edit, recorded here. Step 7's text says `runExport` reads the file writes itself; it gets them through `collectRun`.

## Live check on this project (for the person to read)

On the real report, the figure is now computed per intent: for example 4112.65 h in total over 11 stages that have lines, 553.10 h for this work's earlier intent, 1155.86 h for the complexity-estimate intent. It is still far above `manual h`: the size counts every line written in a stage window (tests, documentation and whole-file rewrites included), and a stage window that stays open for hours or days also counts unrelated writes made in it. The figures are as the requirements define them; no constant was changed.

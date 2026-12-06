# Code Summary: remove the `cocomo h` count lines (aidlc-stage-credits 1.7.2)

## What was built

`report`, `export` (screen summary) and `combine` no longer print the `cocomo h: <figure> over <n> of <m> stages` line, neither the one under the table nor the indented per-intent lines. The `cocomo h` column, `n/a`, the subtotal, the total, the headline, the computation, the `cocomo_hours` field of an export and the rates-file `cocomo` block are unchanged.

## Files modified

- `aidlc-stage-credits/src/intents.mjs`: removed `cocomoCountLine`, the two places in `formatWithHours` that printed it, and the counters only they used; `computeHours` no longer returns `cocomoCount` or `stageCount` in its total (`cocomo`, the sum, stays).
- `aidlc-stage-credits/src/actions.mjs`: removed the import and the two uses of `cocomoCountLine` (the export screen summary and the combine output) and `cocomoOf`; `cocomoSum` and `cocomoN` stay, because the combine table still uses them for the team total and `n/a`.
- `aidlc-stage-credits/package.json`: version 1.7.2.
- Tests: `actions.test.mjs`, `hours.test.mjs` and `cli.test.mjs` (see below).
- Docs: `aidlc-stage-credits/README.md`, `SKILL.md` and the root `README.md` no longer describe the count line; they say the `cocomo h` figure is on the subtotal and total rows and covers the stages that wrote lines (the others show `n/a`).

## Key decisions

- The line is removed from `export` and `combine` as well as `report` (assumption A1 of the requirements, accepted at approval). In the export screen summary the line was the only place the figure appeared, so that screen no longer shows it; the export file still carries `cocomo_hours`.
- Assertions that matched the count line, `cocomoCount` or `stageCount` were rewritten to check the same figure on the subtotal row, the total row (the team total for `combine`), or the total `cocomo` sum, and that no `^\s*(\S+: )?cocomo h:` line is printed. No test was removed without a replacement.
- Some assertions use `TOTAL +[\d.]+` instead of an exact figure, because the total row's credits include the "outside any stage" credits.

## Test coverage

170 tests, all passing (169 before; 1 new regression that runs `report`, `export` and `combine` for one intent and for two and checks that no `cocomo h:` line is printed while the column, `n/a`, the subtotal, the total and the team total keep their figures). A live `report` on this project prints no `cocomo h:` line; its total row still shows the figure. `npm pack --dry-run` builds 1.7.2 with 16 files.

## Tests written but not run

None.

## Deviations from the plan

None beyond the two assertion-style choices above and one added line in the package README saying that before 1.7.2 a count line was printed.

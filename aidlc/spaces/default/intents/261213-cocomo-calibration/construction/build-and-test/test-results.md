# Test Results: COCOMO calibration (1.11.0)

## Build

| Command | Exit | Result |
|---|---|---|
| `npm pack ./aidlc-stage-credits --dry-run` | 0 | `aidlc-stage-credits@1.11.0`, 19 files |

## Unit tests

| Command | Exit | Total | Passed | Failed |
|---|---|---|---|---|
| Scoped command from `unit-test-instructions.md` (8 test files) | 0 | 155 | 155 | 0 |
| Full suite `node --test "aidlc-stage-credits/test/*.test.mjs"` | 0 | 224 | 224 | 0 |

No coverage floor applies (express, Minimal).

## Live checks (on this project, against 1.10.0 from `git archive HEAD`; scratch folder removed afterwards)

| Check | Result |
|---|---|
| `report` text without the new settings, against 1.10.0 | identical |
| `combine` text (two fresh exports), against 1.10.0 | identical |
| `calibrate` without `--yes` | exit 0; the person's rates file unchanged (same hash) |
| `calibrate --yes --rates-file <scratch copy>` | exit 0; adds a `cocomo` block with `factors`; every existing key unchanged |
| Factors written | bugfix 6.580, express 0.243, refactor 0.154 |
| `calibrate --yes` run again | the same factors |
| `report --rates-file <calibrated copy>` | exit 0; settings say "Calibration factors: bugfix 6.580, express 0.243, refactor 0.154; every other scope factor 1 (not calibrated)", lines counted gross; 13 per-intent rows carry `(factor F, N lines/h)` |
| TOTAL row after calibration | `cocomo h` 1703.20 against `manual h` 1754.00; the difference is the intents without lines, which calibration leaves out |
| `calibrate` with `"lines": "net"` | bugfix 86 lines (factor 13.302), express 10 intents and 8608 lines (factor 0.315, 7.1 lines/h), refactor 1708 lines (factor 0.155) |
| A negative `factors.express` | exit 1, nothing printed, message "Rates file .bt-check/bad.json: cocomo.factors.express must be a number above zero." |
| The person's `aidlc/stage-credits-rates.json` after all checks | unchanged (same hash) |

The express factor is 0.243 here, against 0.238 in the Code Generation preview. The current intent now has lines, from this build, so it joined the express fit. This is assumption A1: intents still in progress count.

With `net`, the line totals drop by 15% for express (10,156 to 8,608) and by 47% for bugfix (162 to 86). Repeated full-file rewrites inflated the gross count, but by much less than the COCOMO gap.

## Pages

The page was not compared with 1.10.0. `src/html.mjs` has uncommitted changes from 15:22 that are not part of this build (see `code-summary.md`), so the page differs from the committed 1.10.0 for that reason. The developer's own check, on the working tree with and without the new settings, found the page byte-identical.

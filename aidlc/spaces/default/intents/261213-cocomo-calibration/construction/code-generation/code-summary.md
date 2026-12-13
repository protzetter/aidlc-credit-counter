# Code Summary: calibrate the COCOMO estimate (1.11.0)

## What was built

- `src/cocomo.mjs`:
  - `parseCocomo` accepts `factor` (a number above zero), `factors` (scope to a number above zero) and `lines` (`gross` or `net`), and refuses invalid values with the existing message shape.
  - New `factorFor(settings, scope)` returns the scope factor, else `factor`, else 1.
  - New `LINE_MODES`. The defaults carry `factors: {}` and `lines: 'gross'`.
- `src/changes.mjs`: `parseFileWrites` also returns `tool` for each write. The new `stageCodeLinesNet` implements FR2.3:
  - a later whole write of a file replaces its earlier count;
  - an edit counts added minus removed lines;
  - a file's total is never below 0;
  - a file's lines go to the stage of its last write.
- `src/intents.mjs`: `stageSizes` picks gross or net lines. `computeHours` multiplies each COCOMO share by the scope factor and keeps the uncalibrated `cocomoRaw`.
- `src/actions.mjs`: new `runCalibrate`.
  - It fits factor = sum manual ÷ sum uncalibrated cocomo per scope, over the intents with lines and manual hours above zero.
  - It prints a table and the intents used, and notes scopes resting on one or two intents.
  - It writes only with `--yes`: atomically, keeping the other keys and hand-set scopes, creating the project rates file when absent, and printing the path written.
  - With nothing to calibrate, it exits 1.
  - `report` and `export` pass the line setting and the factor through.
- `src/cli.mjs`: the `calibrate [--rates-file <path>] [--yes]` action and its usage lines.
- `src/explain.mjs`: the line setting, the factors per scope, the calibration sentence, `(factor F, N lines/h)` on each per-intent row, factor and lines/h columns on the page, and the `combine` note. All of this appears only when the rates file sets `factor`, `factors` or `lines` (see Deviations).
- `package.json` is 1.11.0. `README.md`, `SKILL.md` (including "never run `calibrate --yes` unless the person asks") and the root `README.md` describe the new settings and the command.

## Tests

- New `test/calibrate.test.mjs`: 12 tests.
- `test/cocomo.test.mjs`: 7 tests added.
- `test/cli.test.mjs`: the version assertion is now 1.11.0.
- `test/artifacts.test.mjs`: the `parseFileWrites` expectation now includes `tool`.
- Full suite: 224 of 224 pass, checked by the conductor. Scoped command: 155 of 155. `npm pack --dry-run`: 1.11.0, 19 files.

## `calibrate` on this project (preview, run by the conductor; nothing written)

```
scope     intents  lines  manual h  cocomo h  factor  lines/h
bugfix          2    162    373.60     56.78   6.580      0.4
express         9  10156   1101.20   4632.20   0.238      9.2
refactor        1   1723    124.80    812.89   0.154     13.8
```

It notes that `bugfix` rests on two intents and `refactor` on one. With `--yes` it would write `cocomo.factors` to `aidlc/stage-credits-rates.json`.

- **`bugfix` gets a factor above 1.** The two bugfix intents wrote few lines (162 in total) against 373.60 manual hours, so their COCOMO figure is lower than the manual one.
- **Scratch `--yes` check by the developer,** on a copy of the rates file: after calibration, `report` gives `cocomo h` equal to `manual h` for `refactor` (124.80) and `bugfix` (373.60).
  - For `express`, the `cocomo h` total is 1101.21 against a `manual h` of 1198.80 over all express intents.
  - The difference is the express intents without lines, which calibration leaves out. Over the intents it used, both are 1101.20.
- **The person's rates file is untouched:** `aidlc/stage-credits-rates.json` had the same hash before and after.

## Compatibility

The developer compared 1.10.0 with the new code on this project, without the new settings:
- `report` (text and page) and `combine` (text and page) are byte-identical;
- the `export` files differ only in the tool version and the timestamp.

## Deviations reported by the developer

1. **The new explanation text appears only when the rates file sets `factor`, `factors` or `lines`.** FR4.2 asks for the factor line ("or `factor 1 (not calibrated)`") always. NFR1 asks for byte-identical output without the new settings. The two requirements conflict, and the build follows NFR1. The person decides.
2. **One existing test was changed:** the `parseFileWrites` expectation, which now includes `tool`.
3. **A rule not in the plan:** in `net` mode, a write in overlapping stage windows goes to the latest-starting window.

## Found by the conductor, not part of this build

- `src/html.mjs` and `test/html.test.mjs` have uncommitted changes, last written at 15:22. That was after the v1.10.0 release and before this build started at about 17:00.
- The developer's file list does not include them.
- The changes add sticky table headers, a scrolling table wrapper, and repeated row headers on continuation rows.
- They are not in this plan.

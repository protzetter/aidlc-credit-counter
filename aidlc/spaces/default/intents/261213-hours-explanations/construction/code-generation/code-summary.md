# Code Summary: explain the manual hours and the COCOMO hours (1.10.0)

## What was built

The `report` and `combine` text output and both HTML pages now end with "How the hours are worked out". Everything printed before the block is unchanged.

- `aidlc-stage-credits/src/explain.mjs` (new, pure: no file access, no clock):
  - `explainModel` builds the model;
  - `explainText` writes the text block, which starts with an empty line, then `How the hours are worked out:`;
  - `explainHtml` writes the page section: an `h2`, lists, and a table with a caption and `scope` header cells, all escaped.
- The block holds:
  - the definitions of `manual h`, the complexity level and `no complexity`, `actual h` and `saved h`, `adj manual h` (with the 0.25 to 4.0 limit and the `*`), and `cocomo h` (the formula, once per intent and shared by lines, a reference only, rough below about 2,000 lines, and `n/a`);
  - the settings in effect: the hours-table source by kind, the complexity limits, the COCOMO A, B, multiplier product and hours per person-month, any non-nominal rating, and the adjustments state;
  - the inputs per intent: points split into stages and requirement IDs, the level, the lines and the COCOMO figure.
- `combine` gets the same block, with these differences:
  - it adds that manual hours are recomputed from the hours table in effect, and that `cocomo h` and the multipliers come from the exports as their authors computed them;
  - it shows no COCOMO settings and no complexity limits;
  - it has one input line per intent and person: scope, level and `cocomo h`.
- `src/rates.mjs`: `loadRates` also returns `kind` (`built-in`, `project` or `flag`) and `builtInHours`. The existing fields are unchanged.
- `src/actions.mjs`:
  - `adjustHours` returns the adjustments state;
  - `runReport` and `runCombine` append the block;
  - `combineHtml` takes the section;
  - the combine hours data carries `scope` and `level`;
  - `export` is unchanged.
- `src/intents.mjs`: `reportHtml` takes an optional explanation section and places it after the charts, before the notes.
- `package.json` is 1.10.0. `README.md`, `SKILL.md` and the root `README.md` describe the block, changing only their hours sections.

## Tests

- `test/explain.test.mjs` (new, 19 tests): the definitions, the combine-only lines, the three source kinds with no path, a file holding only `cocomo`, limits and non-nominal ratings, the adjustments states, the per-intent and per-person rows, `n/a` and `none`, HTML escaping and structure, determinism, and the line budget.
- `test/actions.test.mjs` and `test/hours.test.mjs`: three tests that compared the full output now compare everything before the block, keeping the same lines.
- `test/cli.test.mjs`: the version assertion is now 1.10.0.
- Full suite: 204 of 204 pass, checked by the conductor. `npm pack --dry-run`: 1.10.0, 19 files.

## Checks the conductor ran itself

- **Text compared with 1.9.0:** `report` on this project, minus the block, is byte-identical to the released 1.9.0 output from `git archive HEAD` (153 lines). The block adds 39 lines for 13 intents.
- **COCOMO figures agree with the table:** the per-intent figures add up to 5097.54 h against the TOTAL `cocomo h` of 5097.55 h, a difference of rounding only (FR4.3).
- **This intent shows `lines: none` while Code Generation is open:** an open stage window ends at the audit log's last event, and the build's writes came after it. They count once the stage closes. This is existing behaviour that this change did not alter.

## Deviations reported by the developer

- For `combine`, the settings say "Complexity level: taken from each export" instead of printing the limits, because `combine` does not use them.
- The per-intent row is shortened to stay on one line (`41 points = 6 stages + 35 IDs, medium; lines: 729; cocomo: 315.67 h`). The heading explains "IDs". Two rows with long intent names are 101 and 103 characters wide, which NFR5 allows for a long name.
- One throwaway debug command used `/tmp`, against the project's scratch-file rule. It was removed straight away and left nothing behind.
- An adjustments-file test first used the wrong file layout. The test was fixed, not the code.

## Not verified

- The page section has not been looked at in a real browser.

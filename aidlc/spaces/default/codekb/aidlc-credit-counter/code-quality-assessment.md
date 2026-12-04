# Code Quality Assessment

## Quick ratings
| Aspect | Rating | Evidence |
|---|---|---|
| Naming clarity | good | descriptive modules and functions; BR/FR tags tie code to requirements |
| Function size | good | small functions; `runCombine` is the longest (about 80 lines) |
| Error handling | good | every action returns a message and exit code; bare `catch {}` skips unreadable sessions, audit shards and lines silently |
| Test presence | good | 56 `node:test` cases across all six source modules, plus a figure check on anonymized real records |
| Duplication | fair | two attribution paths (`attribute` / `attributeIntents`) and two table formatters repeat the window-matching loop |
| Dead code | good | `intentsDir` is now used by `runReport` |

## Tests, lint, CI, docs
- Tests: `node:test`, 56 cases (actions 19, project 9, intents 7, cli 6, credits 6, exportfile 6, figures 3); no coverage config; temp-folder fixtures; figure fixtures in `test/fixtures/real-sample/`.
- Lint/format: none found. CI: GitHub Actions `test.yml` runs `npm test` on Node 22.
- Docs: README.md and SKILL.md describe the all-intents report; JSDoc on exports.

## What the hours-saved feature needs to know
1. **Where scope lives**: only in `aidlc/spaces/<space>/intents/intents.json` (`scope` per entry, matched to a folder by `dirName`; values here `poc`, `refactor`, `express`, `express`). `listIntents` discards it and returns names only, so a scope lookup is new code in project.mjs. A missing or unreadable `intents.json` falls back to folders, which carry no scope, so the lookup needs a stated "unknown scope" behaviour.
2. **Report path** (`runReport`): totals are `{rows:[{intent,stage,credits}], outside, total}`; `formatIntentsReport` builds the table with fixed column widths (`w1` intent, `w2` stage) and a `subtotal` row per intent. A headline or hours column goes here. Tests that pin this layout: `intents.test.mjs` FR2.4 (exact lines), the `dataLines`/`parse` slicing test (`slice(0,6)`, `8,25`, `27`), and regexes in `actions.test.mjs` and `cli.test.mjs` (`/^Intents: N /`, `i-1\s+alpha\s+1\.500`, `subtotal`, `TOTAL`).
3. **Export path** (`runExport` -> `collectRun`): active intent only, `attribute` with `now`; `reportText` prints the older single-intent table. Hours for an export need that intent's scope. `buildExport` is covered by a test asserting exact key order and exact CSV rows (BR3.4), and by round-trip tests with `deepEqual`.
4. **Format version**: `FORMAT_VERSION = 1`. `exportProblem` rejects `> FORMAT_VERSION` (BR4.2); the test "newer format_version" uses `format_version: 2` and will have to move to 3. `csvToExport` demands exactly 8 columns and a fixed header (`CSV_COLUMNS`), and `parseExport` drops unknown fields, so a v2 field set must be added in `buildExport`, `toCsv`, `csvToExport`, `exportProblem` and `parseExport` together, while v1 files must still parse (mixed v1/v2 in `runCombine`, which today keys only on `(person, intent)` and reads `exp.stages`, `exp.outside`).
5. **Combine**: sections are per intent, rows are stage x person with `0.000` fill, TEAM TOTAL sums credits; `actions.test.mjs` BR4.6 parses each row as three columns split on two or more spaces. A v1 export has no scope; the intent's scope would have to come from the export (v2) or a local `intents.json`, which a team lead may not have for another person's intent.
6. **CLI**: `main` accepts `--intent` only for report, `--person`/`--force` only for export, and no `--` option for combine; `USAGE` is matched by tests (`aidlc-stage-credits combine`). `--rates-file` needs a place in each branch. `cli.test.mjs` asserts the package version `1.2.0`.
7. **Rates file location**: the project root is `findProjectRoot(startDir)`; `aidlc/stage-credits-rates.json` would sit directly under `aidlc/`, beside `active-space`, read the same way as `readTrimmed`. No JSON config reader with validation exists; the only JSON parsing in src is `intents.json` and export files, both with silent fallbacks or a reason string.
8. **Output conventions**: all numbers print at 3 decimals; SKILL.md says the output is shown as is, so any new line is shown unchanged. stdout carries the report only; warnings go to stderr.

## Technical debt and other findings
1. **Dependence on Kiro's undocumented session format** (`usage_summary`, `promptTurnSummaries[].unit/usage`, `session.json` paths): a format change gives silent zeros; no format guard.
2. **Audit parsing assumes field order** (Timestamp, Event, Stage on consecutive lines); `parseStageWindows` keys open windows by stage name only, so shards of one intent with the same stage names are joined into one text.
3. **Attribution limits**: credits between stages land on "outside"; bootstrap stages show 0.000; the running stage shows 0 until its turn ends; rejection and loop-back are not handled. In `report`, a still-open window ends at the audit's last time, in `export` at `now`, so the same intent can show different credits.
4. **Path matching**: session paths are compared as strings after trimming trailing `/` (symlinks, case, Windows separators not handled).
5. **Hard-coded names**: `outside a stage` (export, combine) vs `outside any stage` (report) are two different labels.
6. **Packaging**: `bin` entry, `engines` and a release workflow exist; the stated goal (an installable Kiro extension) is not confirmed from the scanned paths.

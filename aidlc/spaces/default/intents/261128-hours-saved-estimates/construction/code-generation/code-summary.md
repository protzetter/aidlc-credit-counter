# Code Summary: manual-hours estimates and hours saved

## Files created or modified (all under `aidlc-stage-credits/`)

- `src/rates.mjs` (new): built-in hours for the 33 stages in scopes poc, refactor, express and default; rates-file loading and validation; fallback chain with the `no rate` flag.
- `src/project.mjs`: `readIntentScopes` reads each intent's `scope` from `intents.json` (missing = `default`).
- `src/intents.mjs`: hours calculation (manual, actual, saved), headline line, manual/actual/saved columns, subtotals and total.
- `src/exportfile.mjs`: export format v2 with `scope` and per-stage `elapsed_hours`; JSON and CSV; v1 still read; versions above 2 refused.
- `src/actions.mjs`: `report`, `export` and `combine` use the rates and print the headline; combine adds an hours block with a "left out" note for v1 files.
- `src/cli.mjs`: `--rates-file` for all three commands and in the usage text.
- `package.json`: version 1.3.0.
- `README.md`, `SKILL.md`: only the hours-saved, rates, `--rates-file` and v2 additions.
- `test/hours.test.mjs` (new, 12 tests); layout updates in `test/actions.test.mjs`, `test/cli.test.mjs`, `test/exportfile.test.mjs`.

## Key implementation decisions

- `listIntents` is unchanged; scopes come from a new `readIntentScopes` (differs from the plan's Step 7 wording, same behaviour).
- `attributeIntents` is unchanged, so credit figures are identical to the previous release. The report without hours data keeps the old layout.
- `export` ends an open stage window at the audit's last timestamp, the same rule `report` uses.
- Combine keeps the existing credit tables and adds one hours block after them.
- A bare `--rates-file <path>` with no action word runs `report`.

## Test coverage summary

68 tests pass (56 existing, 12 new), 0 failures. Every requirement FR1 to FR6 has at least one test that fails when it is broken (see `traceability.json`). Tests deliberately replaced: the "newer format" case (now version 3), the asserted package version, the exact table layout, and the key-order and CSV-row assertions.

## Tests written but not executed in this stage

None. `npm pack ./aidlc-stage-credits --dry-run` shows version 1.3.0 with 11 files.

## Deviations from the plan

- Step 7: scopes read by a new `readIntentScopes` rather than through `listIntents`.
- Appendix A hour numbers are the requirements' proposals and still need the person's confirmation.

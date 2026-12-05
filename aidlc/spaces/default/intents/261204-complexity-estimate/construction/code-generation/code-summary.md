# Code Summary: complexity-based manual-hours estimate

## Files created or modified (all under `aidlc-stage-credits/`)

- `src/complexity.mjs` (new): the three bootstrap stages, the default limits (20 and 45), `complexityPoints` (distinct stages with a window, bootstrap excluded, plus the requirement ID count) and `levelFor`.
- `src/project.mjs`: `readRequirementIdCount` reads the `ids` list of the intent's `inception/requirements-analysis/traceability.json`; a missing, unreadable or empty file gives no complexity.
- `src/rates.mjs`: built-in `levels.small` and `levels.large` for the scopes poc, refactor, express and default (half and double of medium, every stage covered); the rates file accepts per-scope `levels` and a top-level `complexity` object with the two limits; `loadRates` also returns the limits; `resolveHours(rates, scope, stage, level)` takes the level.
- `src/intents.mjs`: hours use the intent's level; rows carry the level; the headline counts intents with no complexity; the report shows `name (level)` or `name (no complexity)`.
- `src/exportfile.mjs`: export format v3 with `complexity` after `scope` (JSON and CSV); v1 and v2 still read; versions above 3 refused.
- `src/actions.mjs`: `report`, `export` and `combine` measure or read the level; `combine` adds a complexity column and marks v2 and empty-level files `no complexity`.
- `package.json`: version 1.4.0.
- `README.md`, `SKILL.md`: only the complexity, rates `levels` and `complexity`, built-in half and double rule, `no complexity` and v3 additions.
- `test/complexity.test.mjs` (new, 3 tests); new and changed tests in `test/hours.test.mjs`, `test/exportfile.test.mjs`, `test/actions.test.mjs`, `test/cli.test.mjs`.

## Key implementation decisions

- The level tables are looked up in the intent's own scope only. A scope without `levels` for that level goes straight to its medium chain, including the fallback to the `default` scope's medium figures (FR2.3, FR2.5).
- Complexity is measured at report or export time from the audit and `traceability.json`; nothing stores or sets it except the v3 export field.
- `medium` is not a valid name inside a rates file `levels` object: medium is the scope's own `default` and `stages`.
- The `Intent:` line printed by `export` also shows `(level)` or `(no complexity)`.
- Credit attribution is unchanged, so credit figures equal 1.3.0's.

## Test coverage summary

79 tests pass (68 existing, 11 new), 0 failures. Every requirement FR1 to FR6 has at least one test that fails when it is broken (see `traceability.json`). Tests deliberately replaced: the "newer than this tool reads" case (now version 4), the asserted package version (1.4.0), the exact table layout, and the key-order and CSV-row assertions. `npm pack --dry-run` shows version 1.4.0 with 12 files.

## Tests written but not executed in this stage

None.

## Deviations from the plan

- None in behaviour. The `Intent:` summary line of `export` shows the level, which the plan did not spell out.
- The 20 and 45 limits and the half and double hours are the proposals in `requirements.md` (A2, A3) and were confirmed by the approval of the requirements.

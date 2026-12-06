# Code Summary: built-in rate table update (aidlc-stage-credits 1.7.1)

## What was built

The built-in manual hours of two stages were raised to the values the person gave, in the four built-in scopes:

| Scope | `code-generation` (was) | `deployment-execution` (was) |
|---|---|---|
| express | 89.6 (16) | 11.2 (2) |
| poc | 44.8 (8) | 5.6 (1) |
| refactor | 89.6 (16) | 11.2 (2) |
| default | 134.4 (24) | 22.4 (4) |

The small and large levels follow by half and double (for example `express` `code-generation` is 44.8 at small and 179.2 at large). The other 31 stages and the four scope defaults (3, 1.5, 3, 6) are unchanged.

## Files modified (in `aidlc-stage-credits/`)

- `src/rates.mjs`: only the eight values in `TABLE`.
- `package.json`: version 1.7.1.
- `test/hours.test.mjs`: two pinned values updated (`express` `code-generation` 16 to 89.6; `express` large `code-generation` 32 to 179.2) and two tests added: one pins the eight new values and checks that the 31 other stages and the four scope defaults keep their old values, plus a small (44.8) and a large (179.2) value; one checks that a complexity level still follows point counts, not hours.
- `test/cli.test.mjs`: the version assertion expects 1.7.1.
- `README.md`: one sentence in the built-in defaults bullet, saying the hours for these two stages rose in 1.7.1 and that `combine` recomputes manual hours from the rates in effect, so every export gets the new hours.

`SKILL.md` and the root `README.md` state no old built-in hour and were not touched. The project rates file `aidlc/stage-credits-rates.json` was not touched.

## Key decisions

- Only constants changed; no code path, file format or command changed.
- No other test or fixture depended on the old hours, so no assertion was weakened.

## Test coverage

169 tests, all passing (167 before; 2 new). `npm pack --dry-run` builds 1.7.1 with 16 files.

## Tests written but not run

None. A real run on this project is unaffected by the new built-ins, because the project rates file replaces them.

## Deviations from the plan

None.

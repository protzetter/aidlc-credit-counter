# Code Summary: Claude Code usage in aidlc-stage-credits

Version 1.16.0 of `aidlc-stage-credits` reads Claude Code usage next to Kiro credits. All 26 plan steps are done. The full package suite passes: 345 tests, 0 failures (baseline before the change: 279 passing, so 66 new net of the expectations that were updated on purpose).

## Files created

- `aidlc-stage-credits/src/prices.mjs`: Claude price table, `parsePrices`, longest-prefix lookup, exact BigInt pico-dollar arithmetic, cents formatting.
- `aidlc-stage-credits/src/claude.mjs`: session-line parser, repeat removal, usage figures, `Write` / `Edit` / `MultiEdit` write parsing.
- `aidlc-stage-credits/src/usage.mjs`: the shared `collectUsage` step used by `report`, `dashboard`, `export` and `calibrate`, with the no-data stop that names both folders.
- `aidlc-stage-credits/test/prices.test.mjs`, `claude.test.mjs`, `usage.test.mjs`, `claude-usage.test.mjs`.
- `aidlc-stage-credits/test/fixtures/claude-sample/`: three invented sessions and `expected.json`, worked out by hand.

## Files modified

- `aidlc-stage-credits/bin/aidlc-stage-credits.mjs`: names the Claude Code folder (`~/.claude/projects`) and passes it as `claudeRoot`.
- `aidlc-stage-credits/src/`: `project.mjs` (session discovery, streaming read), `lib.mjs`, `intents.mjs` (attribution, report model, cost line), `rates.mjs` (reserved `prices` key), `labels.mjs`, `charts.mjs`, `explain.mjs` (part on Claude Code figures), `exportfile.mjs` (format version 6), `actions.mjs`, `cli.mjs`, `dashboard.mjs`.
- `aidlc-stage-credits/dashboard/src/`: `model.js`, `Header.jsx`, `IntentCard.jsx`, `IntentList.jsx`, `IntentDetail.jsx`, `App.jsx`, `styles.css`; and the committed build `dashboard/dist/app.js` and `app.css`, rebuilt with the two commands the plan names.
- `aidlc-stage-credits/README.md`, `SKILL.md`, and the version in the two `package.json` files (1.16.0). `dashboard/package-lock.json` changed only in its package version line, written by npm during the build.
- Existing tests whose expectations changed on purpose: the Kiro-only report keeps its figures and gains a `total dollars (est.)` column, a cost line and a rounding note; the Kiro column is now `Kiro credits`; the "no Kiro data" errors are now the message that names both folders; export is version 6; dashboard data is version 2; two HTML captions changed.

## Key decisions

- The decisions in the plan's "Decisions made in this plan" section are built as written: the repeat with the highest output count wins per (session id, message id); sums are exact BigInt pico-dollars with cents rounded half up once when shown; empty and `<synthetic>` lines are ignored; incomplete records also mark a figure partial; each record is judged by its own working folder; calibrate uses the shared collection and counts both tools' file writes.
- In export version 6 the dollar fields are named `claude_pico_dollars`, because they hold pico-dollars (the design called them `claude_dollars`).
- `combine` adds Claude Code columns only when an export carries Claude Code figures, so older exports print as before.
- `cli.main` reads Claude Code only when `claudeRoot` is passed; the default folder lives in the bin script, so tests never touch a real home folder.
- Correction of the functional design: the spec said repeated message ids were not seen. They are common, and their counts can differ. The code handles it with the highest-output-wins rule.

## Test coverage summary

- 66 new tests across the new modules and the changed layers: prices and exact money, the line parser and repeat rules, session discovery and the no-data stop, attribution, report and export, `combine`, the explanation block, and the dashboard model and frame.
- NFR1 is checked by exact comparison with the hand-made `expected.json`. NFR6 is checked by a generated 100 MB folder read within 10 seconds; it passed here (about 0.4 seconds).

## Tests written but not executed, and checks not made

- Nothing was left unexecuted. The `Write` / `Edit` / `MultiEdit` call shape is tested only on hand-made records, because the Claude Code sessions on this machine held no such calls; against real sessions a stage will show `n/a` for COCOMO until such calls appear and match.
- The command-line tool was not run against real Claude Code sessions, and the rebuilt dashboard page was not opened in a browser. The model, data and frame tests pass.
- The built-in price values were entered from the developer's knowledge of Anthropic's published Claude price list, recorded as of 2026-12-30, and were not fetched. The person must check them before a release. The Opus 4.5 and 4.6 and Sonnet 4.6 prefixes are the most likely to be stale. The file header, explanation block, README and SKILL say so. A model with no matching prefix shows as partial with a count and is never counted as free.

## Deviations from the plan

- `formatReport` in `lib.mjs` is kept for the credits-only table, and `export` uses a new `formatStageUsage` in `intents.mjs`.
- The end-to-end Claude Code tests are in the new `test/claude-usage.test.mjs`, which `unit-test-instructions.md` does not list. It runs with the full-suite command.
- Process slips by the developer, recorded in the stage diary: the fixture session files were written with a one-off `node -e` script, one edit to `src/prices.mjs` used `sed -i`, and an empty `/tmp/none` file was created and removed. The content is correct and tested.

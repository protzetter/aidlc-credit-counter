# Component Inventory
## lib.mjs
- Type: library module. Path: aidlc-stage-credits/src/lib.mjs.
- Responsibility: parse stage windows and credit records, select sessions, attribute credits for ONE intent (`attribute`), format the single-intent table (`formatReport`, used by `export` output). Pure, no I/O.
- Depends on: nothing.
## intents.mjs
- Type: library module. Path: aidlc-stage-credits/src/intents.mjs.
- Responsibility: `attributeIntents` (credits per intent and stage across all intents), `stageElapsedHours`, `computeHours` (manual, actual, saved per intent and stage via `resolveHours`, with the intent's level), `hoursHeadline` (adds no-rate and no-complexity notes), and `formatIntentsReport` (table with credits and hours columns, level beside the intent name, subtotal per intent, `outside any stage` line and TOTAL). Pure.
- Depends on: lib.mjs (`parseStageWindows`), rates.mjs (`DEFAULT_SCOPE`, `resolveHours`).
## rates.mjs
- Type: configuration module. Path: aidlc-stage-credits/src/rates.mjs.
- Responsibility: built-in manual-hours table (33 stages x express/poc/refactor/default, scope defaults, derived small/large levels), `parseRates` validation (scopes, `levels`, reserved `complexity` limits), `loadRates` (`--rates-file` over project file `aidlc/stage-credits-rates.json` over built-ins; returns limits), `resolveHours` fallback chain with level. Reads a file only in `loadRates`.
- Depends on: complexity.mjs (`DEFAULT_LIMITS`), node:fs, node:path.
## complexity.mjs
- Type: library module (new since the prior scan). Path: aidlc-stage-credits/src/complexity.mjs.
- Responsibility: `complexityPoints(windows, idCount)` (distinct non-bootstrap stages + requirement IDs), `levelFor(points, limits)`, `BOOTSTRAP_STAGES`, `DEFAULT_LIMITS`. Pure.
- Depends on: nothing.
## project.mjs
- Type: data-access module. Path: aidlc-stage-credits/src/project.mjs.
- Responsibility: find the project root, active space and active intent; list intents (`listIntents`); read each intent's `scope` (`readIntentScopes`); count requirement IDs (`readRequirementIdCount`, the only stage-artifact reader); read an intent's audit text (`readAudit`, `readIntentAudits`); find the project's Kiro sessions (by `workspacePaths` or `rootPaths`); read credit records. Read-only.
- Depends on: lib.mjs, rates.mjs (`DEFAULT_SCOPE`), node:fs, node:path.
## exportfile.mjs
- Type: library module. Path: aidlc-stage-credits/src/exportfile.mjs.
- Responsibility: build, serialize (JSON/CSV), parse and validate the export file (format version 3, 11 CSV columns; v1 and v2 read). Pure.
- Depends on: lib.mjs (`OUTSIDE`).
## actions.mjs
- Type: service module. Path: aidlc-stage-credits/src/actions.mjs.
- Responsibility: `runReport` (all or named intents, with hours and levels), `runExport` (active intent, via `collectRun`), `runCombine` (with `combineHours`), `levelOfIntent` (private: ID count + windows -> level). Never prints or exits.
- Depends on: lib.mjs, intents.mjs, rates.mjs, complexity.mjs, project.mjs, exportfile.mjs, node:fs, node:os, node:path.
## cli.mjs
- Type: command-line layer. Path: aidlc-stage-credits/src/cli.mjs.
- Responsibility: read the action and options (`--intent`, `--person`, `--force`, `--rates-file`), call the actions, return what to print and the exit code; usage text; tool version from package.json.
- Depends on: actions.mjs, node:fs.
## aidlc-stage-credits.mjs
- Type: entry script (bin). Path: aidlc-stage-credits/bin/aidlc-stage-credits.mjs.
- Responsibility: passes `process.cwd()` and `~/.kiro/sessions` to `main`, prints stdout and stderr, sets the exit code; the only file that prints.
- Depends on: cli.mjs, node:os, node:path.
## actions.test.mjs
- Type: tests (19 cases: report, error paths, export, combine). Path: aidlc-stage-credits/test/actions.test.mjs. Depends on: actions.mjs, exportfile.mjs.
## cli.test.mjs
- Type: tests (6 cases, one spawns the bin script, one compares the version with package.json). Path: aidlc-stage-credits/test/cli.test.mjs. Depends on: cli.mjs.
## complexity.test.mjs
- Type: unit tests (3 cases: points, level limits 20/21/45/46, `readRequirementIdCount` on temp folders). Path: aidlc-stage-credits/test/complexity.test.mjs. Depends on: complexity.mjs, project.mjs.
## credits.test.mjs
- Type: unit tests (6 cases on made-up data). Path: aidlc-stage-credits/test/credits.test.mjs. Depends on: lib.mjs.
## exportfile.test.mjs
- Type: unit tests (8 cases: round trip, exact field list, CSV quoting, rejections including a newer version). Path: aidlc-stage-credits/test/exportfile.test.mjs. Depends on: exportfile.mjs.
## figures.test.mjs
- Type: figure check (3 cases) on anonymized real records. Path: aidlc-stage-credits/test/figures.test.mjs. Fixtures: test/fixtures/real-sample/{records,windows,expected}.json. Depends on: lib.mjs.
## hours.test.mjs
- Type: tests (18 cases: built-in rates, rates file and `--rates-file`, fallback chain, scopes, hours columns and headline, export round trip, combine hours, complexity levels in rates, report, export and combine). Path: aidlc-stage-credits/test/hours.test.mjs. Depends on: rates.mjs, project.mjs, intents.mjs, exportfile.mjs, actions.mjs, cli.mjs.
## intents.test.mjs
- Type: unit tests (7 cases: cross-intent attribution, overlap, open windows, exact table layout, subtotals). Path: aidlc-stage-credits/test/intents.test.mjs. Depends on: intents.mjs.
## project.test.mjs
- Type: unit tests (9 cases on temp folders, incl. `listIntents`, `readIntentAudits`). Path: aidlc-stage-credits/test/project.test.mjs. Depends on: project.mjs.
## Outside the focused scan (prior knowledge kept)
- .github/workflows/test.yml and release.yml: CI (tests on Node 22; release).

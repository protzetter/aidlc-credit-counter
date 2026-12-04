# Component Inventory

## lib.mjs
- Type: library module. Path: aidlc-stage-credits/src/lib.mjs.
- Responsibility: parse stage windows and credit records, select sessions, attribute credits for ONE intent (`attribute`), format the single-intent table (`formatReport`, used by `export` output). Pure, no I/O.
- Depends on: nothing.

## intents.mjs
- Type: library module (new since the prior scan). Path: aidlc-stage-credits/src/intents.mjs.
- Responsibility: `attributeIntents` (credits per intent and stage across all intents, one shared pool of windows) and `formatIntentsReport` (intent, stage, credits table with a subtotal per intent, `outside any stage` line and TOTAL). Pure.
- Depends on: lib.mjs (`parseStageWindows`).

## project.mjs
- Type: data-access module. Path: aidlc-stage-credits/src/project.mjs.
- Responsibility: find the project root, active space and active intent; list intents (`listIntents`: `dirName` of each `intents.json` entry, else intent folders); read an intent's audit text (`readAudit`, `readIntentAudits`); find the project's Kiro sessions (by `workspacePaths` or `rootPaths`); read credit records. Read-only.
- Depends on: lib.mjs, node:fs, node:path.

## exportfile.mjs
- Type: library module. Path: aidlc-stage-credits/src/exportfile.mjs.
- Responsibility: build, serialize (JSON/CSV), parse and validate the export file (format version 1, 8 CSV columns). Pure.
- Depends on: lib.mjs (`OUTSIDE`).

## actions.mjs
- Type: service module. Path: aidlc-stage-credits/src/actions.mjs.
- Responsibility: `runReport` (all or named intents), `runExport` (active intent, via `collectRun`), `runCombine`. Never prints or exits.
- Depends on: lib.mjs, intents.mjs, project.mjs, exportfile.mjs, node:fs, node:os, node:path.

## cli.mjs
- Type: command-line layer. Path: aidlc-stage-credits/src/cli.mjs.
- Responsibility: read the action and options (`--intent`, `--person`, `--force`), call the actions, return what to print and the exit code; usage text; tool version from package.json.
- Depends on: actions.mjs, node:fs.

## actions.test.mjs
- Type: tests (19 cases: report, error paths, export, combine). Path: aidlc-stage-credits/test/actions.test.mjs. Depends on: actions.mjs, exportfile.mjs.

## cli.test.mjs
- Type: tests (6 cases, one spawns the bin script, one asserts package version 1.2.0). Path: aidlc-stage-credits/test/cli.test.mjs. Depends on: cli.mjs.

## credits.test.mjs
- Type: unit tests (6 cases on made-up data). Path: aidlc-stage-credits/test/credits.test.mjs. Depends on: lib.mjs.

## exportfile.test.mjs
- Type: unit tests (6 cases: round trip, exact field list, CSV quoting, rejections including `format_version: 2` as newer). Path: aidlc-stage-credits/test/exportfile.test.mjs. Depends on: exportfile.mjs.

## figures.test.mjs
- Type: figure check (3 cases) on anonymized real records. Path: aidlc-stage-credits/test/figures.test.mjs. Fixtures: test/fixtures/real-sample/{records,windows,expected}.json. Depends on: lib.mjs.

## intents.test.mjs
- Type: unit tests (7 cases: cross-intent attribution, overlap, open windows, exact table layout, subtotals). Path: aidlc-stage-credits/test/intents.test.mjs. Depends on: intents.mjs.

## project.test.mjs
- Type: unit tests (9 cases on temp folders, incl. `listIntents`, `readIntentAudits`). Path: aidlc-stage-credits/test/project.test.mjs. Depends on: project.mjs.

## Outside the focused scan (read only briefly, prior knowledge kept)
- aidlc-stage-credits/bin/aidlc-stage-credits.mjs: entry; passes `process.cwd()` and `~/.kiro/sessions` to `main`, prints stdout and stderr, sets the exit code.
- SKILL.md: Kiro skill definition (output shown unchanged; `--intent` described). package.json: manifest (`aidlc-stage-credits` 1.2.0, private, ESM, `bin`, `engines.node >=22`, `files`: bin, src, SKILL.md, README.md).

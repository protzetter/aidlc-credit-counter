# Component Inventory
## lib.mjs
- Type: library module. Path: aidlc-stage-credits/src/lib.mjs.
- Responsibility: parse stage windows (start, complete and skip events) and credit records, select sessions, attribute credits for ONE intent (`attribute`), format the single-intent table (`formatReport`). Pure.
- Depends on: nothing.
## intents.mjs
- Type: library module. Path: aidlc-stage-credits/src/intents.mjs.
- Responsibility: `attributeIntents`, `stageElapsedHours`, `computeHours` (manual, actual, saved per intent and stage via `resolveHours`), `hoursHeadline` (adds no-rate, no-complexity and adjusted notes), `formatIntentsReport` (`formatWithHours`: table with credits and hours columns, subtotal per intent, total). Pure.
- Depends on: lib.mjs, rates.mjs, adjust.mjs.
## rates.mjs
- Type: configuration module. Path: aidlc-stage-credits/src/rates.mjs.
- Responsibility: built-in manual-hours table, `parseRates` validation (reserved keys `complexity`, `assistant`; strict, named errors), `loadRates` (`--rates-file` over project file over built-ins; returns limits and assistant), `resolveHours` fallback chain with level. Reads a file only in `loadRates`.
- Depends on: complexity.mjs, node:fs, node:path.
## complexity.mjs
- Type: library module. Path: aidlc-stage-credits/src/complexity.mjs.
- Responsibility: `complexityPoints(windows, idCount)`, `levelFor(points, limits)`, `BOOTSTRAP_STAGES`, `DEFAULT_LIMITS`. Pure.
- Depends on: nothing.
## adjust.mjs
- Type: library module. Path: aidlc-stage-credits/src/adjust.mjs.
- Responsibility: `parseAdjustments` (validate the file text, drop `basis` unless asked), `clampMultiplier` (0.25 to 4.0), `applyAdjustments` (adds multiplier, clamped, adjManual, adjSaved to rows and totals; unmatched-entry warnings), `extractReply`, `mergeAdjustments`, `serializeAdjustments`. It computes no multiplier itself. Pure.
- Depends on: nothing.
## assistant.mjs
- Type: adapter module (uncommitted edits at scan time). Path: aidlc-stage-credits/src/assistant.mjs.
- Responsibility: `splitCommand`, `buildPrompt` (evidence of changed files with `+added -removed`, never contents), `runAssistant` (`spawnSync`, no shell, timeout, error messages). The only program started besides git.
- Depends on: adjust.mjs, node:child_process.
## changes.mjs
- Type: library module. Path: aidlc-stage-credits/src/changes.mjs.
- Responsibility: `writeSize` and `parseFileWrites` (write tool calls with lines added and removed), `projectRelative` (skips `aidlc`, `.kiro`, `.git`; no source/test/docs split), `changedFilesInWindows`, `parseGitLog`, `commitsBetween`, `locateChanges`. Pure.
- Depends on: node:path.
## project.mjs
- Type: data-access module. Path: aidlc-stage-credits/src/project.mjs.
- Responsibility: find the project root, active space and intent; list intents and read scopes; count requirement IDs; read audit text; find Kiro sessions and credit records; `loadAdjustments`, `writeAdjustments`; `stageArtifactFiles`; `commitsInWindow`; `readFileWrites`; `readGitHistory` (runs `git log`).
- Depends on: lib.mjs, rates.mjs, adjust.mjs, changes.mjs, node:fs, node:path, node:child_process.
## exportfile.mjs
- Type: library module. Path: aidlc-stage-credits/src/exportfile.mjs.
- Responsibility: build, serialize (JSON/CSV), parse and validate the export file (format version 4, 12 CSV columns incl. multiplier; v1 to v3 read; higher versions refused). Pure.
- Depends on: lib.mjs (`OUTSIDE`).
## actions.mjs
- Type: service module. Path: aidlc-stage-credits/src/actions.mjs.
- Responsibility: `runReport`, `runExport` (active intent, via `collectRun`), `runCombine` (with `combineHours`), `runArtifacts`, `runAdjust`; private `adjustHours` (the one place the adjustments are loaded and applied for report and export), `collectStageEvidence` (per stage files, changed files, commits; shared by `artifacts` and `adjust`), `levelOfIntent`, `reportText`, `pickIntents`. Never prints or exits.
- Depends on: lib, intents, rates, complexity, adjust, assistant, changes, project, exportfile, node:fs, node:os, node:path.
## cli.mjs
- Type: command-line layer. Path: aidlc-stage-credits/src/cli.mjs.
- Responsibility: read the action and options (`--intent`, `--person`, `--force`, `--rates-file`, `--adjust-file`, `--no-llm-adjust`, `--all`, `--assistant`, `--timeout`, `--yes`), call the actions, return what to print and the exit code; usage text; tool version from package.json.
- Depends on: actions.mjs, node:fs.
## aidlc-stage-credits.mjs
- Type: entry script (bin). Path: aidlc-stage-credits/bin/aidlc-stage-credits.mjs.
- Responsibility: passes `process.cwd()` and `~/.kiro/sessions` to `main`, prints stdout and stderr, sets the exit code; the only file that prints.
- Depends on: cli.mjs, node:os, node:path.
## actions.test.mjs
- 38 cases: report, errors, export, combine, adjusted columns, artifacts, adjust; temp-folder `fixture()`. Depends on actions.mjs, exportfile.mjs.
## adjust.test.mjs
- 13 cases: parse, clamp, apply, reply extraction, merge, serialize, atomic write. Depends on adjust.mjs, project.mjs.
## artifacts.test.mjs
- 13 cases: adjustments loading, stage files, git windows, file-write parsing with sizes, changed files, locate changes, no-dependency and no-network check on src and bin. Depends on actions.mjs, project.mjs, changes.mjs.
## assistant.test.mjs
- 6 cases: command split, prompt content, run with `fake-assistant.mjs`, failures, no shell, assistant entry of the rates file. Depends on assistant.mjs, rates.mjs.
## cli.test.mjs
- 8 cases: action routing, options in both forms, usage, tool version, spawn of the bin script. Depends on cli.mjs.
## complexity.test.mjs
- 3 cases: points, levels at the limits, requirement-ID count. Depends on complexity.mjs, project.mjs.
## credits.test.mjs
- 7 cases: windows, credit records, session selection, attribution, report table. Depends on lib.mjs.
## exportfile.test.mjs
- 12 cases: JSON and CSV round trip, allowed fields only, rejects, v1 to v4 reading, version 5 refused. Depends on exportfile.mjs, adjust.mjs.
## figures.test.mjs
- 3 cases: anonymized real records against `expected.json` at 3 decimals, field scan. Depends on lib.mjs and the fixture.
## hours.test.mjs
- 19 cases: rates (built-ins, files, fallback, levels, limits), computeHours, table layout, adjusted columns, report, export, combine, `--rates-file` in all actions. Depends on rates, adjust, project, intents, exportfile, actions, cli.
## intents.test.mjs
- 7 cases: all-intents attribution, overlap, open windows, exact table layout. Depends on intents.mjs.
## project.test.mjs
- 9 cases: project root, space, intent, audit text, sessions, intents list, missing audit. Depends on project.mjs.
## fake-assistant.mjs
- Test helper (not a test file): stand-in assistant with modes json, prose, unknown, empty, text, fail, failout, failsilent, sleep, args. Used by assistant, actions and cli tests.
## Outside the deep scan (prior knowledge kept)
- aidlc-stage-credits/test/fixtures/real-sample/ (records.json, windows.json, expected.json) and .github/workflows/test.yml, release.yml.

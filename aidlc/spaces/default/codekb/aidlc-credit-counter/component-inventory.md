# Component Inventory
## lib.mjs
- Type: library module. Path: aidlc-stage-credits/src/lib.mjs.
- Responsibility: parse stage windows (start, complete and skip events) and credit records, select sessions, attribute credits for ONE intent (`attribute`), format the single-intent table (`formatReport`). Pure.
- Depends on: nothing.
## intents.mjs
- Type: library module. Path: aidlc-stage-credits/src/intents.mjs.
- Responsibility: `attributeIntents`, `stageElapsedHours`, `computeHours` (manual, actual, saved per intent and stage via `resolveHours`), `hoursHeadline` (adds no-rate, no-complexity and adjusted notes), `formatIntentsReport` (table with credits and hours columns). Pure.
- Depends on: lib.mjs, rates.mjs.
## rates.mjs
- Type: configuration module. Path: aidlc-stage-credits/src/rates.mjs.
- Responsibility: built-in manual-hours table, `parseRates` validation, `loadRates` (`--rates-file` over project file over built-ins; returns limits), `resolveHours` fallback chain with level. Reads a file only in `loadRates`.
- Depends on: complexity.mjs, node:fs, node:path.
## complexity.mjs
- Type: library module. Path: aidlc-stage-credits/src/complexity.mjs.
- Responsibility: `complexityPoints(windows, idCount)`, `levelFor(points, limits)`, `BOOTSTRAP_STAGES`, `DEFAULT_LIMITS`. Pure.
- Depends on: nothing.
## adjust.mjs
- Type: library module (adjustment logic; in the working tree modified since the build). Path: aidlc-stage-credits/src/adjust.mjs.
- Responsibility: `parseAdjustments` (validate the adjustments file text, drop `basis`), `clampMultiplier` (0.25 to 4.0), `applyAdjustments` (adds multiplier, clamped, adjManual, adjSaved to rows and totals; unmatched-entry warnings). It computes no multiplier from content. Pure.
- Depends on: nothing.
## changes.mjs
- Type: library module (new, untracked in git). Path: aidlc-stage-credits/src/changes.mjs.
- Responsibility: for `artifacts`: file writes from Kiro session text (`parseFileWrites`, `writeSize` lines added and removed), `projectRelative` (skips `aidlc`, `.kiro`, `.git`), `changedFilesInWindows`, `parseGitLog`, `commitsBetween`, `locateChanges` (first later commit per file, else uncommitted). Pure.
- Depends on: node:path.
## project.mjs
- Type: data-access module. Path: aidlc-stage-credits/src/project.mjs.
- Responsibility: find the project root, active space and intent; list intents and read scopes; count requirement IDs; read audit text; find Kiro sessions and credit records; `loadAdjustments`; `stageArtifactFiles`; `commitsInWindow`; `readFileWrites`; `readGitHistory` (runs `git log`). Read-only.
- Depends on: lib.mjs, rates.mjs, adjust.mjs, changes.mjs, node:fs, node:path, node:child_process.
## exportfile.mjs
- Type: library module. Path: aidlc-stage-credits/src/exportfile.mjs.
- Responsibility: build, serialize (JSON/CSV), parse and validate the export file (format version 4, 12 CSV columns incl. multiplier; v1 to v3 read). Pure.
- Depends on: lib.mjs (`OUTSIDE`).
## actions.mjs
- Type: service module. Path: aidlc-stage-credits/src/actions.mjs.
- Responsibility: `runReport`, `runExport` (active intent, via `collectRun`), `runCombine` (with `combineHours`), `runArtifacts`; private `adjustHours` (the single place the adjustments are loaded and applied for report and export), `levelOfIntent`, `reportText`. Never prints or exits.
- Depends on: lib, intents, rates, complexity, adjust, changes, project, exportfile, node:fs, node:os, node:path.
## cli.mjs
- Type: command-line layer. Path: aidlc-stage-credits/src/cli.mjs.
- Responsibility: read the action and options (`--intent`, `--person`, `--force`, `--rates-file`, `--adjust-file`, `--no-llm-adjust`), call the actions, return what to print and the exit code; usage text; tool version from package.json.
- Depends on: actions.mjs, node:fs.
## aidlc-stage-credits.mjs
- Type: entry script (bin). Path: aidlc-stage-credits/bin/aidlc-stage-credits.mjs.
- Responsibility: passes `process.cwd()` and `~/.kiro/sessions` to `main`, prints stdout and stderr, sets the exit code; the only file that prints.
- Depends on: cli.mjs, node:os, node:path.
## Tests (aidlc-stage-credits/test/)
- actions.test.mjs (26 cases: report, errors, export, combine), adjust.test.mjs (7), artifacts.test.mjs (13: artifacts action and changes logic), cli.test.mjs (7, one spawns the bin script), complexity.test.mjs (3), credits.test.mjs (7), exportfile.test.mjs (12), figures.test.mjs (3, anonymized real records in fixtures/real-sample/), hours.test.mjs (19), intents.test.mjs (7), project.test.mjs (9). Counts are of `test(` calls; adjust, artifacts, credits and cli files were listed, not read line by line.
- Each test file depends on the module it names; hours.test.mjs also uses rates, project, intents, exportfile, actions and cli.
## Outside the focused scan (prior knowledge kept)
- .github/workflows/test.yml (tests on Node 22 in aidlc-stage-credits) and release.yml.

# Component Inventory
Paths are under aidlc-stage-credits/. Entries marked (prior) were not re-read in depth this run; their text is kept from the earlier scan, plus what the export lists showed.
## lib.mjs
- Type: library module. Path: src/lib.mjs.
- Responsibility: `parseStageWindows` (STAGE_STARTED, STAGE_COMPLETED, STAGE_SKIPPED blocks; an open window ends at `now` or the last timestamp), `parseCreditRecords`, `selectSessions`, one-intent `attribute` and `formatReport`. Pure.
- Depends on: nothing.
## intents.mjs
- Type: library module. Path: src/intents.mjs.
- Responsibility: `attributeIntents`, `stageElapsedHours`, `stageSizes` (gross or net lines), `computeHours` (manual, actual, saved, COCOMO share times scope factor), `hoursHeadline`, `reportModel`, `formatIntentsReport`, `reportHtml` (KPI figures, sortable summary table, bar charts, per-intent details with timeline, explanation). Pure.
- Depends on: lib.mjs, rates.mjs, adjust.mjs, cocomo.mjs, changes.mjs, html.mjs, charts.mjs.
## rates.mjs
- Type: configuration module. Path: src/rates.mjs.
- Responsibility: built-in manual-hours table (`TABLE`, 33 stages, `STAGES`), `parseRates`, `loadRates`, `resolveHours`. Reads a file only in `loadRates`. (prior; first 60 lines re-read)
- Depends on: complexity.mjs, cocomo.mjs, node:fs, node:path.
## cocomo.mjs
- Type: library module. Path: src/cocomo.mjs.
- Responsibility: COCOMO II.2000 tables, `DEFAULT_COCOMO`, `parseCocomo` (fields `a`, `hours_per_person_month`, `scale`, `multipliers`, `factor`, `factors`, `lines`), `factorFor`, `cocomoHours`, `allocateCocomo`, `LINE_MODES`. Pure. (skimmed)
- Depends on: nothing.
## complexity.mjs
- Type: library module. Path: src/complexity.mjs.
- Responsibility: `complexityPoints`, `levelFor`, `BOOTSTRAP_STAGES`, `DEFAULT_LIMITS`. Pure. (skimmed)
- Depends on: nothing.
## adjust.mjs
- Type: library module. Path: src/adjust.mjs.
- Responsibility: parse, clamp (0.25 to 4.0), apply, merge, serialize adjustments. Pure. (prior)
- Depends on: nothing.
## assistant.mjs
- Type: adapter module. Path: src/assistant.mjs.
- Responsibility: `splitCommand`, `buildPrompt`, `runAssistant` (`spawnSync`, no shell). The only program started besides git. (prior)
- Depends on: adjust.mjs, node:child_process.
## changes.mjs
- Type: library module. Path: src/changes.mjs.
- Responsibility: `writeSize`, `parseFileWrites`, `projectRelative` (skips `aidlc`, `.kiro`, `.git`), `changedFilesInWindows`, `stageCodeLines`, `stageCodeLinesNet`, `parseGitLog`, `commitsBetween`, `locateChanges`. Pure. (skimmed)
- Depends on: node:path.
## explain.mjs
- Type: library module. Path: src/explain.mjs.
- Responsibility: the block "How the hours are worked out" as text and HTML: `explainModel` (now with `calibrated`), `explainText`, `explainHtml`. Pure. (skimmed)
- Depends on: adjust.mjs, cocomo.mjs, complexity.mjs, html.mjs.
## project.mjs
- Type: data-access module. Path: src/project.mjs.
- Responsibility: project root, active space and intent, `listIntents`, `readIntentScopes`, `readRequirementIdCount`, `readAudit`, `readIntentAudits`, `findSessions`, `readCreditRecords`, `loadAdjustments`, `writeAdjustments` (temp file then rename), `stageArtifactFiles`, `readFileWrites`, `readGitHistory`, `commitsInWindow` (exported, unused).
- Depends on: lib.mjs, rates.mjs, adjust.mjs, changes.mjs, node:fs, node:path, node:child_process.
## exportfile.mjs
- Type: library module. Path: src/exportfile.mjs.
- Responsibility: build, serialize (JSON/CSV), parse and validate the export file (format version 5, 13 CSV columns; v1 to v4 read; higher refused). Pure.
- Depends on: lib.mjs (`OUTSIDE`).
## html.mjs
- Type: library module. Path: src/html.mjs.
- Responsibility: `escapeHtml`, `renderTable` (caption, scoped headers, sortable option, row links), `renderPage` (HTML5 shell, inline CSS, optional script, section nav), `SORT_SCRIPT`. Pure.
- Depends on: nothing.
## charts.mjs
- Type: library module. Path: src/charts.mjs.
- Responsibility: Okabe-Ito `PALETTE` and `SERIES_COLOURS`, `niceTicks`, `barChart`, `timelineChart`, `legend`, `formatUtc`, `CHART_CSS`, `CHART_SCRIPT`. Pure. (skimmed)
- Depends on: nothing found.
## actions.mjs
- Type: service module. Path: src/actions.mjs.
- Responsibility: `runReport`, `runExport`, `runCombine`, `runArtifacts`, `runAdjust`, `runCalibrate`; private `collectRun`, `collectStageEvidence`, `adjustHours`, `levelOfIntent`, `reportExplainRow`, `combineHours`, `combineHtml`, `pickIntents`, `writeHtmlFile`. Never prints or exits.
- Depends on: lib, intents, rates, cocomo, complexity, adjust, assistant, changes, project, exportfile, explain, html, charts, node:fs, node:os, node:path.
## cli.mjs
- Type: command-line layer. Path: src/cli.mjs.
- Responsibility: reads action and options, calls the actions, returns what to print and the exit code; `USAGE`; `toolVersion`.
- Depends on: actions.mjs, node:fs.
## aidlc-stage-credits.mjs
- Type: entry script (bin). Path: bin/aidlc-stage-credits.mjs.
- Responsibility: passes `process.cwd()` and `~/.kiro/sessions` to `main`, prints stdout and stderr, sets the exit code; the only file that prints.
- Depends on: cli.mjs, node:os, node:path.
## Tests (not read this run)
- 17 files in test/: actions, adjust, artifacts, assistant, calibrate (new), charts, cli, cocomo, complexity, credits, explain, exportfile, figures, hours, html, intents, project (`*.test.mjs`); helper `fake-assistant.mjs`; fixtures in test/fixtures/real-sample/. Per-file content: see the earlier store prose in code-quality-assessment.md and the file names.

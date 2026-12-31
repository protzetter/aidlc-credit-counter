# Component Inventory
Paths are under aidlc-stage-credits/. Entries marked (prior) keep the earlier scan's text; they were not re-read in depth this run.
## lib.mjs
- Type: library module. Path: src/lib.mjs.
- Responsibility: `parseStageWindows` (STAGE_STARTED, STAGE_COMPLETED, STAGE_SKIPPED; a restart closes the open window; an open window ends at `now` or the last time), `stageIdleMs` (waiting time per stage), `parseCreditRecords` (Kiro `usage_summary` to `{timestamp, credits}`), `selectSessions`, one-intent `attribute` and `formatReport`. Pure.
- Depends on: nothing.
## intents.mjs
- Type: library module. Path: src/intents.mjs.
- Responsibility: `attributeIntents`, `stageElapsedHours`, `stageSizes`, `computeHours`, `hoursHeadline`, `reportModel` (owns the column head), `formatIntentsReport` (widths from the head), `reportHtml` (KPI figures, sortable table, bar charts, per-intent details, explanation and nav link). Pure.
- Depends on: lib.mjs, rates.mjs, adjust.mjs, labels.mjs, cocomo.mjs, changes.mjs, html.mjs, charts.mjs.
## rates.mjs
- Type: configuration module. Path: src/rates.mjs.
- Responsibility: built-in hours table (`TABLE`, `STAGES`, `BUILT_IN_RATES` with small/large at half/double), `parseRates` (scopes, `levels`, `complexity`, `assistant`, `cocomo`, `money`), `loadRates` (returns `rates`, `source`, `kind`, `limits`, `cocomo`, `money`, `builtInHours`, `assistant?`), `hoursTable`, `builtInCounts`, `resolveHours`, `DEFAULT_CREDIT_COST`. Reads a file only in `loadRates`.
- Depends on: complexity.mjs, cocomo.mjs, node:fs, node:path.
## labels.mjs
- Type: library module. Path: src/labels.mjs.
- Responsibility: `LABELS` (the words of the hours figures, frozen) and `hoursText`; the one place for hours words, so no surface says `h` or `adj`. Contains no word for credits or a usage source. Pure.
- Depends on: nothing.
## explain.mjs
- Type: library module. Path: src/explain.mjs.
- Responsibility: the block "How the hours are worked out" as text (`explainText`, wrapped at 100 columns) and HTML (`explainHtml`: lists, the per-scope hours tables and the inputs table); `explainModel` takes `kind`, `hoursSource`, `limits`, `cocomo`, `adjustments`, `calibrated`, `rows`, `rates`, `stageRows` and builds `tables` and a worked `example`. Figure definitions and settings are literal text built from `LABELS`. Pure.
- Depends on: adjust.mjs, cocomo.mjs, complexity.mjs, html.mjs, labels.mjs, rates.mjs.
## cocomo.mjs
- Type: library module. Path: src/cocomo.mjs.
- Responsibility: COCOMO II.2000 tables, `DEFAULT_COCOMO` (A 2.94, 152 hours per person-month), `parseCocomo`, `factorFor`, `cocomoHours`, `allocateCocomo`, `LINE_MODES`. Pure.
- Depends on: nothing.
## complexity.mjs
- Type: library module. Path: src/complexity.mjs.
- Responsibility: `BOOTSTRAP_STAGES`, `DEFAULT_LIMITS` (20, 45), `complexityPoints`, `levelFor`. Pure.
- Depends on: nothing.
## dashboard.mjs
- Type: library module. Path: src/dashboard.mjs.
- Responsibility: `buildDashboardData` (per-intent figures, stage states, windows, `money`, `description`, `explanationHtml`), `embedJson` (script-safe), `dashboardPage`, `readBundle` (reads `dashboard/dist/app.js` and `app.css`; the only file access). The page has no date of its own.
- Depends on: lib.mjs, rates.mjs (`DEFAULT_CREDIT_COST`), node:fs.
## progress.mjs
- Type: data-access module. Path: src/progress.mjs.
- Responsibility: `parseStatePlan` (stage lines of `aidlc-state.md`, bootstrap stages left out), `readIntentProgress`.
- Depends on: project.mjs, node:fs, node:path.
## dashboard-app
- Type: React app (separate package). Path: dashboard/ (src, test, vite.config.js, dist).
- Responsibility: `App.jsx` (theme, hash route, controls, disclaimer "not an official Kiro or AI-DLC product"), `Header.jsx` (tiles: hours saved, value of saved hours, credit cost, `Kiro credits`), `IntentList.jsx` (`LEGEND`: "Credits are what Kiro charged for the work"), `IntentCard.jsx` (`Kiro credits`), `IntentDetail.jsx` (tiles with `Kiro credits` and hours; stage table with `Credits`, `Actual hours`, `Manual hours`, `Estimated saved hours`, `Adjusted manual hours`, `COCOMO hours`, marks), `Explanation.jsx` (collapsible block, shows `data.explanationHtml`), `model.js` (formatting incl. `fmtCredits` and `fmtMoney`, sort, filter, route, `savedFigure`, `byHandLine`, `timelineBars`), `ProgressBar.jsx`, `main.jsx`, `styles.css`. `dist/app.js` and `app.css` are committed and must be rebuilt after a source change. Read this run: `model.js` in full and the credits and money lines of the JSX files; the rest skimmed.
- Depends on: react, react-dom, vite and @vitejs/plugin-react (dev).
## adjust.mjs
- Type: library module. Path: src/adjust.mjs.
- Responsibility: parse, limit (0.25 to 4.0, `MULTIPLIER_MIN`/`MAX`), apply, merge, serialize adjustments. Pure. (prior)
- Depends on: nothing.
## assistant.mjs
- Type: adapter module. Path: src/assistant.mjs.
- Responsibility: `splitCommand`, `buildPrompt`, `runAssistant` (`spawnSync`, no shell). (prior)
- Depends on: adjust.mjs, node:child_process.
## changes.mjs
- Type: library module. Path: src/changes.mjs.
- Responsibility: file writes from Kiro session text (`fs_write`, `str_replace`, `fs_append`; a failed result drops the call, an interrupted one keeps it), `stageCodeLines`, `stageCodeLinesNet`, git log parse, change location; skips `aidlc`, `.kiro`, `.git`. Pure. (prior; head of file read this run)
- Depends on: node:path.
## project.mjs
- Type: data-access module. Path: src/project.mjs.
- Responsibility: project root, active space and intent, `listIntents`, `readIntentScopes`, `readRequirementIdCount`, `readAudit`, `readIntentAudits`, Kiro `findSessions`, `readCreditRecords`, `readFileWrites`, adjustments read and write (`writeAdjustments`: temp file then rename), `stageArtifactFiles`, `readGitHistory`, `commitsInWindow` (exported, not used by the actions read), `readProjectDescription` (`PRODUCT.md`).
- Depends on: lib.mjs, rates.mjs, adjust.mjs, changes.mjs, node:fs, node:path, node:child_process.
## exportfile.mjs
- Type: library module. Path: src/exportfile.mjs.
- Responsibility: build, serialize (JSON/CSV), parse and validate the export file (v5; v1 to v4 read; newer refused). Field names `elapsed_hours`, `cocomo_hours` are file format. Pure.
- Depends on: lib.mjs (`OUTSIDE`).
## html.mjs
- Type: library module. Path: src/html.mjs.
- Responsibility: `escapeHtml`, `renderTable` (caption, scoped headers, sortable option), `renderPage`, `SORT_SCRIPT`. No hour label. Pure.
- Depends on: nothing.
## charts.mjs
- Type: library module. Path: src/charts.mjs.
- Responsibility: palette and `SERIES_COLOURS` (one fixed colour per named series, including `credits`), `niceTicks`, `barChart` (`unit` becomes the value suffix in bars and hover), `timelineChart` (hover ends in `hours`), `CHART_CSS`, `CHART_SCRIPT`. Pure.
- Depends on: html.mjs.
## actions.mjs
- Type: service module. Path: src/actions.mjs.
- Responsibility: `runReport`, `runDashboard`, `runExport`, `runCombine`, `runArtifacts`, `runAdjust`, `runCalibrate`; private `collectReportRun` (builds the explain model), `collectRun`, `adjustHours`, `levelOfIntent`, `reportExplainRow`, `combineHours`, `combineHoursText`, `combineSectionText`, `combineHtml`, `writeHtmlFile` (temp file, hard link or rename), `collectStageEvidence`, `formatEvidence`. Never prints or exits. Requires Kiro data for every usage-reading action.
- Depends on: lib, intents, rates, labels, cocomo, complexity, adjust, assistant, changes, project, exportfile, explain, dashboard, progress, html, charts, node:fs, node:os, node:path.
## cli.mjs
- Type: command-line layer. Path: src/cli.mjs.
- Responsibility: action and options, calls the actions, returns what to print and the exit code; `USAGE`; `toolVersion` (reads `package.json`).
- Depends on: actions.mjs, node:fs.
## aidlc-stage-credits.mjs
- Type: entry script (bin). Path: bin/aidlc-stage-credits.mjs.
- Responsibility: passes `process.cwd()` and `~/.kiro/sessions` to `main`, prints, sets the exit code; the only file that prints.
- Depends on: cli.mjs, node:os, node:path.
## Tests
- 24 files in test/ (actions, adjust, artifacts, assistant, calibrate, charts, cli, cocomo, complexity, credits, dashboard-command, dashboard, description, exportfile, explain, figures, hours, html, idle, intents, money, progress, project, rate-table), `fake-assistant.mjs`, fixtures in test/fixtures/real-sample/ (`records.json`, `windows.json`, `expected.json`); `dashboard/test/model.test.mjs` and `frame.test.mjs`. Files that pin text: code-quality-assessment.md.

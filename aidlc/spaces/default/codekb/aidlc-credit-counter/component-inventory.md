# Component Inventory
Paths are under aidlc-stage-credits/. Entries marked (prior) keep the earlier scan's text; they were not re-read in depth this run. Hour-label strings per component: api-documentation.md "Hour labels and the rate table" and developer-scan.md.
## lib.mjs
- Type: library module. Path: src/lib.mjs.
- Responsibility: `parseStageWindows` (STAGE_STARTED, STAGE_COMPLETED, STAGE_SKIPPED), `parseCreditRecords`, `selectSessions`, one-intent `attribute` and `formatReport`. Pure. (prior)
- Depends on: nothing.
## intents.mjs
- Type: library module. Path: src/intents.mjs.
- Responsibility: `attributeIntents`, `stageElapsedHours`, `stageSizes`, `computeHours`, `hoursHeadline` (prints ` h`), `reportModel` (owns the column head `manual h`, `actual h`, `saved h`, `adj manual h`, `cocomo h`, `adj saved h`), `formatIntentsReport` (widths from the head), `reportHtml` (KPI figures with unit `h`, sortable table, bar charts with `unit: 'h'`, per-intent details, explanation and nav link). Pure.
- Depends on: lib.mjs, rates.mjs, adjust.mjs, cocomo.mjs, changes.mjs, html.mjs, charts.mjs.
## rates.mjs
- Type: configuration module. Path: src/rates.mjs.
- Responsibility: built-in hours table (`TABLE`, `STAGES`, `BUILT_IN_RATES` with small/large at half/double), `parseRates` (scopes, `levels`, `complexity`, `assistant`, `cocomo`), `loadRates` (returns `rates`, `source`, `kind`, `limits`, `cocomo`, `builtInHours`, `assistant?`), `resolveHours`. Reads a file only in `loadRates`.
- Depends on: complexity.mjs, cocomo.mjs, node:fs, node:path.
## explain.mjs
- Type: library module. Path: src/explain.mjs.
- Responsibility: the block "How the hours are worked out" as text (`explainText`, wrapped at 100 columns) and HTML (`explainHtml`: lists plus the inputs table); `explainModel` keeps only `hoursSource`, `limits`, `cocomo`, `adjustments`, `calibrated`, `rows`. Definitions, settings and row sentences are literal text with "h" labels. Pure.
- Depends on: adjust.mjs, cocomo.mjs, complexity.mjs, html.mjs.
## cocomo.mjs
- Type: library module. Path: src/cocomo.mjs.
- Responsibility: COCOMO II.2000 tables, `DEFAULT_COCOMO` (A 2.94, 152 hours per person-month), `parseCocomo`, `factorFor`, `cocomoHours`, `allocateCocomo`, `LINE_MODES`. No display label. Pure.
- Depends on: nothing.
## complexity.mjs
- Type: library module. Path: src/complexity.mjs.
- Responsibility: `BOOTSTRAP_STAGES`, `DEFAULT_LIMITS` (20, 45), `complexityPoints`, `levelFor`. Pure.
- Depends on: nothing.
## dashboard.mjs
- Type: library module. Path: src/dashboard.mjs.
- Responsibility: `buildDashboardData` (per-intent figures, stage states, windows, `explanationHtml`), `embedJson` (script-safe), `dashboardPage`, `readBundle` (reads `dashboard/dist/app.js` and `app.css`; the only file access). No hour-unit string of its own.
- Depends on: lib.mjs, node:fs.
## progress.mjs
- Type: data-access module. Path: src/progress.mjs.
- Responsibility: `parseStatePlan` (stage lines of `aidlc-state.md`, bootstrap stages left out), `readIntentProgress`.
- Depends on: project.mjs, node:fs, node:path.
## dashboard-app
- Type: React app (separate package). Path: dashboard/ (src, test, vite.config.js, dist).
- Responsibility: `App.jsx`, `Header.jsx` (tiles, `unit="h"`, notes `h adjusted`, `h by hand`, `h actual`), `IntentList.jsx`, `IntentCard.jsx`, `IntentDetail.jsx` (tiles with unit `h`, stage table heads `Actual h`, `Manual h`, `Est. saved h`, `Adj. manual h`, `COCOMO h`, definitions sentence, explain link), `Explanation.jsx` (collapsible block, shows `data.explanationHtml`, COCOMO note), `model.js` (formatting, sort, `savedFigure`, `byHandLine`, timeline), `ProgressBar.jsx`, `main.jsx`, `styles.css`. `dist/app.js` and `app.css` are committed and must be rebuilt after a source change.
- Depends on: react, react-dom, vite (dev).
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
- Responsibility: file writes from session text, `stageCodeLines`, `stageCodeLinesNet`, git log parse, change location; skips `aidlc`, `.kiro`, `.git`. Pure. (prior)
- Depends on: node:path.
## project.mjs
- Type: data-access module. Path: src/project.mjs.
- Responsibility: project root, active space and intent, `listIntents`, `readIntentScopes`, `readRequirementIdCount`, `readAudit`, `readIntentAudits`, `findSessions`, `readCreditRecords`, adjustments read and write, `stageArtifactFiles`, `readFileWrites`, `readGitHistory`. (prior)
- Depends on: lib.mjs, rates.mjs, adjust.mjs, changes.mjs, node:fs, node:path, node:child_process.
## exportfile.mjs
- Type: library module. Path: src/exportfile.mjs.
- Responsibility: build, serialize (JSON/CSV), parse and validate the export file (v5; v1 to v4 read). Field names `elapsed_hours`, `cocomo_hours` are file format. Pure.
- Depends on: lib.mjs.
## html.mjs
- Type: library module. Path: src/html.mjs.
- Responsibility: `escapeHtml`, `renderTable` (caption, scoped headers, sortable option), `renderPage`, `SORT_SCRIPT`. No hour label. Pure.
- Depends on: nothing.
## charts.mjs
- Type: library module. Path: src/charts.mjs.
- Responsibility: palette, `niceTicks`, `barChart` (`unit` becomes the value suffix in bars and hover), `timelineChart` (hover ends in ` h`), `CHART_CSS`, `CHART_SCRIPT`. Pure.
- Depends on: nothing found.
## actions.mjs
- Type: service module. Path: src/actions.mjs.
- Responsibility: `runReport`, `runDashboard`, `runExport`, `runCombine`, `runArtifacts`, `runAdjust`, `runCalibrate`; private `collectReportRun` (builds the explain model), `collectRun`, `levelOfIntent`, `reportExplainRow`, `combineHours` (combine head), `combineHoursText`, `combineHtml`, `writeHtmlFile`. Never prints or exits.
- Depends on: lib, intents, rates, cocomo, complexity, adjust, assistant, changes, project, exportfile, explain, dashboard, progress, html, charts, node:fs, node:os, node:path.
## cli.mjs
- Type: command-line layer. Path: src/cli.mjs.
- Responsibility: action and options, calls the actions, returns what to print and the exit code; `USAGE`; `toolVersion`.
- Depends on: actions.mjs, node:fs.
## aidlc-stage-credits.mjs
- Type: entry script (bin). Path: bin/aidlc-stage-credits.mjs.
- Responsibility: passes `process.cwd()` and `~/.kiro/sessions` to `main`, prints, sets the exit code; the only file that prints. (prior)
- Depends on: cli.mjs, node:os, node:path.
## Tests
- 20 files in test/ (actions, adjust, artifacts, assistant, calibrate, charts, cli, cocomo, complexity, credits, dashboard-command, dashboard, explain, exportfile, figures, hours, html, intents, progress, project), `fake-assistant.mjs`, fixtures in test/fixtures/real-sample/; `dashboard/test/model.test.mjs`. Files that pin hour strings: code-quality-assessment.md.

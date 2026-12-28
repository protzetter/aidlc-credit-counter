# Code Structure
## Layout
```
aidlc-stage-credits/
  package.json              Configuration (ESM, bin entry, engines node>=22, version 1.13.1, files incl. dashboard/dist, test script covers test/ and dashboard/test/)
  SKILL.md, README.md       Skill definition and package documentation
  bin/aidlc-stage-credits.mjs   Entry: the only file that prints and sets the exit code
  src/cli.mjs               Controller: argument parsing, USAGE, tool version (7 actions)
  src/actions.mjs           Service (about 1,060 lines): runReport, runDashboard, runExport, runCombine, runArtifacts, runAdjust, runCalibrate, collectReportRun, collectRun, reportExplainRow, levelOfIntent, combineHours, combineHoursText, combineHtml, writeHtmlFile
  src/project.mjs           Data access: project root, space, intents, scopes, audit text, requirement-ID count, sessions, credit records, adjustments, artifact files, git history, file writes
  src/lib.mjs               Utility: pure parsing (stage windows incl. STAGE_SKIPPED), credit records, one-intent attribution and table
  src/intents.mjs           Utility: all-intents attribution, stage sizes, computeHours, hoursHeadline, reportModel (column head), text table, reportHtml
  src/rates.mjs             Config: built-in manual-hours table (TABLE, 33 stages, STAGES), BUILT_IN_RATES, parseRates, loadRates, resolveHours
  src/cocomo.mjs            Utility: COCOMO II.2000 tables, DEFAULT_COCOMO, parseCocomo, cocomoHours, allocateCocomo, factorFor
  src/complexity.mjs        Utility: BOOTSTRAP_STAGES, DEFAULT_LIMITS (20, 45), complexityPoints, levelFor
  src/explain.mjs           Utility: the block "How the hours are worked out" as text and HTML (EXPLAIN_TITLE, explainModel, explainText, explainHtml)
  src/dashboard.mjs         Utility: buildDashboardData, embedJson, dashboardPage, readBundle (reads dashboard/dist)
  src/progress.mjs          Utility: parseStatePlan, readIntentProgress (reads aidlc-state.md stage list)
  src/adjust.mjs, assistant.mjs, changes.mjs   Adjustments, assistant adapter, file-write sizes and git log
  src/exportfile.mjs        Utility: export object (v5), JSON/CSV write and read, validation
  src/html.mjs, charts.mjs  Utility: escapeHtml, renderTable, renderPage, SORT_SCRIPT; palette, barChart, timelineChart, CHART_CSS, CHART_SCRIPT
  test/*.test.mjs           Tests: 20 files plus fake-assistant.mjs; fixtures in test/fixtures/real-sample/
  dashboard/                React app (separate package): src/{App,Header,IntentList,IntentCard,IntentDetail,Explanation,ProgressBar,main}.jsx, model.js, styles.css; test/model.test.mjs; vite.config.js; dist/app.js and app.css (committed build output); node_modules/ (not scanned)
.github/workflows/          test.yml, release.yml
docs/estimation_user_manual.md   User manual of the hour figures
```
The optional rates and adjustments files live in the user's project at `aidlc/stage-credits-rates.json` and `aidlc/stage-credits-adjustments.json`. The dashboard needs `npm install --prefix aidlc-stage-credits/dashboard` and `npm run build --prefix aidlc-stage-credits/dashboard` to refresh `dist/`.
## Patterns
- Functional core, thin I/O layer; named exports only; JSDoc on most exports; business-rule tags (BR, FR, NFR) in comments.
- Times are epoch milliseconds. Shapes: windows `{stage,start,end}`, records `{timestamp,credits}`, writes `{timestamp,path,added,removed}`; hours rows and `reportModel` shape: api-documentation.md.
- Errors: actions return `{stdout:'', stderr, exitCode}` through `fail()`; rates and adjustments file problems return `{error}`; unreadable files and bad lines are skipped by empty `catch`.
- Every function takes folders as arguments, so tests use temp folders.
- Text layout: column widths come from the head text and cell lengths (`formatWithHours`, `combineHoursText`, calibrate table), so a longer heading changes the layout.
- Options: `cli.main` has one option loop per action; a new action needs a branch in `main` and a line in `USAGE`.
- Imports flow one way (dependencies.md). Exports and signatures: api-documentation.md.

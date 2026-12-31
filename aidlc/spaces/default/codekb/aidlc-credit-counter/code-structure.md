# Code Structure
## Layout
```
aidlc-stage-credits/
  package.json              Configuration (ESM, bin entry, engines node>=22, version 1.15.1, files incl. dashboard/dist, test script covers test/ and dashboard/test/)
  SKILL.md, README.md       Skill definition and package documentation
  bin/aidlc-stage-credits.mjs   Entry: the only file that prints and sets the exit code; names the Kiro folder (~/.kiro/sessions)
  src/cli.mjs               Controller: argument parsing, USAGE, tool version (7 actions)
  src/actions.mjs           Service (1,085 lines): runReport, runDashboard, runExport, runCombine, runArtifacts, runAdjust, runCalibrate, collectReportRun, collectRun, reportExplainRow, levelOfIntent, adjustHours, combineHours, combineHoursText, combineSectionText, combineHtml, writeHtmlFile, collectStageEvidence, formatEvidence
  src/project.mjs           Data access: project root, space, intents, scopes, audit text, requirement-ID count, Kiro sessions, credit records, adjustments (read and write), artifact files, git history, file writes, PRODUCT.md description
  src/lib.mjs               Utility: pure parsing (stage windows incl. STAGE_SKIPPED, idle time), credit records, session filter, one-intent attribution and table
  src/intents.mjs           Utility: all-intents attribution, stage sizes, elapsed hours, computeHours, hoursHeadline, reportModel (column head), text table, reportHtml
  src/rates.mjs             Config: built-in manual-hours table (TABLE, 33 stages, STAGES), BUILT_IN_RATES, parseRates (scopes, complexity, assistant, cocomo, money), loadRates, resolveHours, hoursTable, DEFAULT_CREDIT_COST
  src/labels.mjs            Utility: the words of every hours figure (LABELS, hoursText)
  src/cocomo.mjs            Utility: COCOMO II.2000 tables, DEFAULT_COCOMO, parseCocomo, cocomoHours, allocateCocomo, factorFor
  src/complexity.mjs        Utility: BOOTSTRAP_STAGES, DEFAULT_LIMITS (20, 45), complexityPoints, levelFor
  src/explain.mjs           Utility: the block "How the hours are worked out" as text and HTML (EXPLAIN_TITLE, EXPLAIN_HEADINGS, explainModel, explainText, explainHtml, RATES_EXAMPLE)
  src/dashboard.mjs         Utility: buildDashboardData, embedJson, dashboardPage, readBundle (reads dashboard/dist)
  src/progress.mjs          Utility: parseStatePlan, readIntentProgress (reads aidlc-state.md stage list)
  src/adjust.mjs, assistant.mjs, changes.mjs   Adjustments, assistant adapter, file-write sizes and git log
  src/exportfile.mjs        Utility: export object (v5), JSON/CSV write and read, validation
  src/html.mjs, charts.mjs  Utility: escapeHtml, renderTable, renderPage, SORT_SCRIPT; palette, SERIES_COLOURS, barChart, timelineChart, CHART_CSS, CHART_SCRIPT
  test/*.test.mjs           Tests: 24 files plus fake-assistant.mjs; fixtures in test/fixtures/real-sample/ (records.json, windows.json, expected.json)
  dashboard/                React app (separate package): src/{App,Header,IntentList,IntentCard,IntentDetail,Explanation,ProgressBar,main}.jsx, model.js, styles.css; test/model.test.mjs, test/frame.test.mjs; vite.config.js; index.html; dist/app.js and app.css (committed build output, not opened); node_modules/ (not scanned)
.github/workflows/          test.yml, release.yml (outside this scan's deep paths)
docs/estimation_user_manual.md   User manual of the hour figures (outside this scan's deep paths)
```
The optional rates and adjustments files live in the user's project at `aidlc/stage-credits-rates.json` and `aidlc/stage-credits-adjustments.json`. The dashboard needs `npm install --prefix aidlc-stage-credits/dashboard` and `npm run build --prefix aidlc-stage-credits/dashboard` to refresh `dist/`.
## Patterns
- Functional core, thin I/O layer; named exports only; JSDoc on most exports; business-rule tags (BR, FR, NFR) in comments.
- Times are epoch milliseconds. Shapes: windows `{stage,start,end}`, records `{timestamp,credits}`, writes `{timestamp,path,added,removed}`; hours rows and `reportModel` shape: api-documentation.md.
- Errors: actions return `{stdout:'', stderr, exitCode}` through `fail()`; rates and adjustments file problems return `{error}` naming file and field; unreadable files and bad lines are skipped by empty `catch`.
- Every function takes folders as arguments (`startDir`, `sessionsRoot`, `projectDir`), so tests use temp folders; no use of the real home folder outside `bin`.
- Text layout: column widths come from the head text and cell lengths (`formatWithHours`, `combineHoursText`, calibrate table), so a longer heading changes the layout.
- Options: `cli.main` has one option loop per action; a new action needs a branch in `main` and a line in `USAGE`; `pathOption` and `valueOption` read `--x v` and `--x=v`.
- Imports flow one way (dependencies.md). Exports and signatures: api-documentation.md.
- Test pattern: each test file builds a temp project (`put(file, text)`, `realpathSync(mkdtempSync(...))`), a fake Kiro sessions folder (`ws/s1/session.json` with `workspacePaths`, `messages.jsonl` with `usage_summary` lines), and an audit file with `STAGE_STARTED`/`STAGE_COMPLETED` blocks; then calls `main` or an `run*` action and matches the text. Data for the dashboard test is read back out of the `<script id="dashboard-data">` block.

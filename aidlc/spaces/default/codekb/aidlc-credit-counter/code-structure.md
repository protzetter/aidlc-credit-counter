# Code Structure
## Layout
```
aidlc-stage-credits/
  package.json              Configuration (ESM, bin entry, engines node>=22, test script, version 1.11.0)
  SKILL.md                  Skill definition for Kiro (not read this run)
  README.md                 Documentation (not read this run)
  bin/aidlc-stage-credits.mjs   Entry: the only file that prints and sets the exit code
  src/cli.mjs               Controller: argument parsing, usage text, tool version (6 actions)
  src/actions.mjs           Service (about 950 lines): runReport, runExport, runCombine, runArtifacts, runAdjust, runCalibrate, collectRun, collectStageEvidence, combineHours, combineHtml, writeHtmlFile, levelOfIntent, reportExplainRow
  src/project.mjs           Data access: project root, space, intents, scopes, audit text, requirement-ID count, sessions, credit records, adjustments (read and write), artifact files, git history, file writes
  src/lib.mjs               Utility: pure parsing (stage windows incl. STAGE_SKIPPED), credit records, one-intent attribution and table
  src/intents.mjs           Utility: all-intents attribution, stage sizes, hours computation, headline, reportModel, text table, reportHtml
  src/rates.mjs             Config: built-in manual-hours table (33 stages), rates file load and validation
  src/cocomo.mjs            Utility: COCOMO II.2000 tables, parseCocomo, cocomoHours, allocateCocomo, factorFor, LINE_MODES
  src/complexity.mjs        Utility: complexity points and level
  src/adjust.mjs            Utility: adjustments parse, clamp, apply, merge, serialize
  src/assistant.mjs         Adapter: split the assistant command, build the prompt, run the program
  src/changes.mjs           Utility: file writes from session text, stageCodeLines, stageCodeLinesNet, git log parse, change location
  src/explain.mjs           Utility: explanation block as text and HTML
  src/exportfile.mjs        Utility: export object (v5), JSON/CSV write and read, validation
  src/html.mjs              Utility: escapeHtml, renderTable, renderPage, SORT_SCRIPT
  src/charts.mjs            Utility: palette, series colours, niceTicks, barChart, timelineChart, CHART_CSS, CHART_SCRIPT
  test/*.test.mjs           Tests: 17 test files (calibrate.test.mjs new) plus test/fake-assistant.mjs
  test/fixtures/real-sample/  Anonymized records, windows and expected figures (not opened)
.github/workflows/          test.yml, release.yml (not opened)
```
The optional rates and adjustments files live outside the package at `aidlc/stage-credits-rates.json` and `aidlc/stage-credits-adjustments.json` in the user's project. There is no frontend, no `public/` or `web/` folder and no JavaScript build.
## Patterns
- Functional core, thin I/O layer; named exports only; JSDoc on most exports; business-rule tags (BR, FR, NFR) in comments.
- Times are epoch milliseconds. Shapes: windows `{stage,start,end}`, records `{timestamp,credits}`, writes `{timestamp,path,added,removed}`; one-intent totals `{stages:[{stage,credits}], outside, total}`; all-intents totals `{rows:[{intent,stage,credits}], outside, total}`; hours rows and `reportModel` shape: architecture.md and api-documentation.md.
- Errors: actions return `{stdout:'', stderr, exitCode}` through `fail()`; rates and adjustments file problems return `{error}`; unreadable files and bad lines are skipped by empty `catch`; unmatched adjustment entries are `Warning:` lines on stderr.
- Every function takes folders as arguments, so tests use temp folders; the bin script supplies `process.cwd()` and `~/.kiro/sessions`.
- Options: `cli.main` has one option loop per action; `pathOption` and `valueOption` are shared readers; a new action needs a branch in `main` and a line in `USAGE`.
- Imports flow one way (dependencies.md).
Exports and signatures: see api-documentation.md.

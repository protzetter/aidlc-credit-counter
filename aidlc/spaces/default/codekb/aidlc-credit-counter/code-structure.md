# Code Structure
## Layout
```
aidlc-stage-credits/
  package.json              Configuration (ESM, bin entry, engines node>=22, test script, version 1.10.0)
  SKILL.md                  Skill definition: run steps, options, `adjust`, hand route for the adjustments file, explanation block, cocomo column
  README.md                 Documentation (usage, --html, hours saved, explanation block, COCOMO II baseline with the `cocomo` block, adjusted hours, adjust, complexity, export v5)
  bin/aidlc-stage-credits.mjs   Entry: the only file that prints and sets the exit code
  src/cli.mjs               Controller: argument parsing, usage text, tool version
  src/actions.mjs           Service (about 800 lines): runReport, runExport, runCombine, runArtifacts, runAdjust, adjustHours, collectRun, collectStageEvidence, combineHours, combineHoursText, combineHtml, writeHtmlFile, levelOfIntent, reportExplainRow
  src/project.mjs           Data access: project root, space, intents, scopes, audit text, requirement-ID count, sessions, credit records, adjustments file (read and write), artifact files, git history (readGitHistory; commitsInWindow unused by actions), file writes (readFileWrites)
  src/lib.mjs               Utility: pure parsing (windows incl. STAGE_SKIPPED), one-intent attribution and table
  src/intents.mjs           Utility: pure all-intents attribution, stage sizes, hours computation (with COCOMO shares), headline, reportModel, text table, reportHtml
  src/rates.mjs             Config: built-in manual-hours table (small/large levels), rates file load and validation (reserved keys complexity, assistant, cocomo)
  src/cocomo.mjs            Utility: COCOMO II.2000 tables, DEFAULT_COCOMO, parseCocomo, cocomoHours, allocateCocomo (pure)
  src/complexity.mjs        Utility: complexity points and level (pure)
  src/adjust.mjs            Utility: adjustments-file parse, clamp, apply, assistant reply extract, merge, serialize (pure)
  src/assistant.mjs         Adapter: split the assistant command, build the prompt, run the program (spawnSync, no shell)
  src/changes.mjs           Utility: file writes (with lines added and removed) from session text, stageCodeLines, git log parse, changed files per window, change location (pure)
  src/explain.mjs           Utility (new in 1.10.0): explanation block "How the hours are worked out" as text and HTML, from a model (pure)
  src/exportfile.mjs        Utility: export object (v5), JSON/CSV write and read, validation (pure)
  src/html.mjs              Utility: escapeHtml, renderTable, renderPage (self-contained HTML5 shell; pure)
  src/charts.mjs            Utility: palette and series colours, niceTicks, barChart and timelineChart SVG, CHART_CSS, CHART_SCRIPT (pure)
  test/*.test.mjs           Tests: 16 test files (explain.test.mjs is new in 1.10.0) plus test/fake-assistant.mjs (stand-in assistant)
  test/fixtures/real-sample/  Anonymized records, windows and expected figures (JSON); not opened this run
.github/workflows/          test.yml (npm test in aidlc-stage-credits, Node 22), release.yml (tag v*, version check, npm pack); not opened this run
OUTCOMES.md                 Record of the first version
```
Everything else at the root belongs to AI-DLC and is out of scope. The optional rates and adjustments files live outside the package at `aidlc/stage-credits-rates.json` and `aidlc/stage-credits-adjustments.json` in the user's project.
## Patterns
- Functional core, thin I/O layer; named exports only; JSDoc on most exports; business-rule tags (BR, FR, NFR) in comments and test names.
- Pure module style (`rates.mjs`, `complexity.mjs`, `cocomo.mjs`): header comment, exported constants, `isHours`/`isObject`/`isPositive` helpers, errors returned as `{error: "Rates file <label>: <field> ..."}` and never thrown.
- Times are epoch milliseconds; windows are `{stage,start,end}`, records `{timestamp,credits}`, writes `{timestamp,path,added,removed}`, changed files `{path,writes,added,removed}`; sizes `Map<intent, Map<stage, lines>>`; one-intent totals `{stages:[{stage,credits}], outside, total}`; all-intents totals `{rows:[{intent,stage,credits}], outside, total}`; hours rows `{intent,scope,level,stage,manual,actual,saved,noRate,cocomo}` and, after `applyAdjustments`, also `{multiplier,clamped,adjManual,adjSaved}`; hours totals add `noComplexityCount, cocomo, adjManual, adjSaved, clampedCount`.
- COCOMO settings shape (`DEFAULT_COCOMO`, `parseCocomo().settings`): `{a, hoursPerPersonMonth, scale:{PREC,FLEX,RESL,TEAM,PMAT}, multipliers:{17 names}}` with resolved numbers; the rates-file form uses `hours_per_person_month` and rating-name strings.
- `reportModel` returns `{head, body, footnote, data}`: `head` is the 7 figure columns, `body` rows `{intent, stage, cells, kind?}` (null = rule line), `footnote` one string or null, `data` plain numbers for the page.
- `explainModel` returns `{kind:'report'|'combine', hoursSource, limits, cocomo, adjustments, rows}`; `explainText` and `explainHtml` read it; text items wrap at 100 columns.
- Adjustments are `Map<intent, Map<stage, {multiplier, basis?}>>`; rates `{scope:{default?, stages?, levels?}}` with `limits`, `cocomo` (settings, always present), `kind` (`built-in|project|flag`), `builtInHours` and optional `assistant` from `loadRates`; a level is `'small' | 'medium' | 'large' | null`.
- Errors: actions return `{stdout:'', stderr, exitCode}` (`fail()` in actions.mjs); unreadable files and bad lines are skipped by empty `catch`; rates and adjustments file problems return `{error}`; unmatched adjustment entries are `Warning:` lines on stderr.
- Every function takes folders as arguments (`startDir`, `sessionsRoot`), so tests use temp folders; the bin script supplies `process.cwd()` and `~/.kiro/sessions`. Table layout uses per-formatter `line()` helpers with padEnd/padStart widths computed from the cell texts.
- Options: `cli.main` has one loop per action; `pathOption` (`--rates-file`, `--adjust-file`) and `valueOption` (`--html`) are the shared readers; the flag `--no-llm-adjust` is the constant `NO_ADJUST`; a new action needs its own branch in `main` and a line in `USAGE`.
- Imports flow one way: bin -> cli -> actions -> project/exportfile/intents/rates/complexity/adjust/assistant/changes/explain/html/charts -> lib; `rates -> complexity, cocomo`, `intents -> lib, rates, adjust, cocomo, changes, html, charts`, `explain -> adjust, cocomo, complexity, html`, `assistant -> adjust`, `project -> lib, rates, adjust, changes`. No cycles noticed.
Exports and signatures: see api-documentation.md.

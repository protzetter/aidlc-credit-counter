## Architecture Analysis
### System Overview
A small local command-line tool plus a Kiro skill file. Layers: the bin script prints and sets the exit code; `cli.mjs` parses arguments; `actions.mjs` runs the six actions; `project.mjs` reads the project, audit, intents.json, `traceability.json`, the adjustments file, git history and Kiro session files; `lib.mjs`, `intents.mjs`, `complexity.mjs`, `adjust.mjs`, `cocomo.mjs`, `changes.mjs`, `explain.mjs`, `rates.mjs`, `exportfile.mjs`, `html.mjs` and `charts.mjs` hold the logic; `assistant.mjs` starts the assistant program. No server, network or database. Writers: `export` (the named file), `--html` (the named page), `adjust --yes` (adjustments file), `calibrate --yes` (rates file). `project.mjs` runs `git log` through `execFileSync`; `assistant.mjs` uses `spawnSync` (no shell).
### Architectural Style
Layered functional core with an imperative edge. Evidence: all modules except `project.mjs` (reader), `rates.mjs` `loadRates` (file read) and `actions.mjs` writers do no file access; `actions.mjs` returns `{stdout, stderr, exitCode}` and never prints; only `bin/aidlc-stage-credits.mjs` prints and ends the process. Everything is synchronous. Rendering is shared through models: `reportModel` (intents.mjs) builds head/body/footnote/data once for text and HTML; `explainModel` (explain.mjs) likewise. `export` (`reportText`) and `combine` (`combineHours`, `combineHtml`) have their own printers.
### Component Relationships
```mermaid
flowchart LR
  Skill[SKILL.md] -->|instructs Kiro| Bin[bin/aidlc-stage-credits.mjs]
  Bin --> Cli[cli.mjs main]
  Cli --> Act[actions.mjs]
  Act --> Proj[project.mjs]
  Act --> Lib[lib.mjs]
  Act --> Ints[intents.mjs]
  Act --> Exp[exportfile.mjs]
  Act --> Rates[rates.mjs]
  Act --> Coco[cocomo.mjs]
  Act --> Expl[explain.mjs]
  Act --> Html[html.mjs]
  Act --> Charts[charts.mjs]
  Act --> Chg[changes.mjs]
  Act --> Adj[adjust.mjs]
  Act --> Asst[assistant.mjs]
  Ints --> Lib
  Ints --> Rates
  Ints --> Coco
  Ints --> Chg
  Ints --> Html
  Ints --> Charts
  Proj --> Lib
  Proj -->|reads| Sessions[(~/.kiro/sessions: session.json, messages.jsonl, sub-executions)]
  Proj -->|reads| Audit[(intents/INTENT/audit/*.md)]
  Proj -->|reads| IntentsJson[(intents.json dirName, scope)]
  Proj -->|reads| Trace[(INTENT/inception/requirements-analysis/traceability.json)]
  Proj -->|git log names and times| Git[(project git history)]
  Rates -->|reads| RatesFile[(aidlc/stage-credits-rates.json)]
  Act -->|export writes| File[(file.json or file.csv)]
  Act -->|--html writes| Page[(report.html)]
```
Text fallback: the skill tells Kiro to run the bin script; it calls `cli.mjs`, which calls `actions.mjs`. Actions use `project.mjs` to read space, intents, scopes, audit files, requirement IDs, adjustments, git and sessions; `rates.mjs` loads rates; `intents.mjs` and `lib.mjs` attribute credits and compute hours; `cocomo.mjs` and `changes.mjs` give the COCOMO figure and size; `explain.mjs`, `html.mjs`, `charts.mjs` render. Full import list: dependencies.md.
### Data Flow
1. `report` (`runReport`): `findProjectRoot`, `readActiveSpace`, `listIntents`, optional `--intent` filter, `readIntentAudits`, `loadRates`, `findSessions`, `readCreditRecords`, `attributeIntents`, `levelOfIntent`, `stageSizes` (gross or net lines per `cocomo.lines`), `computeHours` (rows `{intent, scope, level, stage, manual, actual, saved, noRate, cocomo}`; COCOMO once per intent, split by line share, times `factorFor(scope)`), `adjustHours` (adds `multiplier, clamped, adjManual, adjSaved`), then `hoursHeadline`, `formatIntentsReport` (text) and the explanation block. With `--html` the same totals and hours go through `reportModel` into `reportHtml` and `writeHtmlFile`. Warnings go to stderr.
2. `export` (`collectRun`): ACTIVE intent only; same hours path; `buildExport` (v5) and `serializeExport`; stdout is `reportText`.
3. `combine`: `parseExport` per file (v1 to v5), newest per (person, intent), `combineHours` recomputes manual hours from current rates and exported multiplier, cocomo from exported `cocomo_hours`; `--html` adds `combineHtml`.
4. `artifacts` and `adjust`: `collectStageEvidence` per intent and stage (record files, Kiro writes, git commits); `runAdjust` adds assistant prompt, reply check, merge and `writeAdjustments`.
5. `calibrate` (`runCalibrate`): same reads as `report`; uncalibrated COCOMO per intent; per scope `factor = sum(manual) / sum(cocomo)`; table printed; with `--yes` merges `cocomo.factors` into the rates file in effect through `writeAdjustments`.
6. COCOMO size path: Kiro `tool_call` of `fs_write|str_replace|fs_append` -> `parseFileWrites` -> `readFileWrites` -> `stageSizes` (`stageCodeLines`, or `stageCodeLinesNet` when `lines` is `net`) -> `allocateCocomo`.
### Dashboard data seams (intent react-dashboard)
- **Best per-intent data object**: `reportModel(totals, hours).data` = `{intents:[{intent, label, credits, manual, actual, saved, adjManual, cocomo, adjSaved, stages:[{stage, credits}]}], outside, outsideRow, totalRow}`. It exists only inside `runReport`; nothing returns it to a caller or prints it as JSON. A UI needs a new JSON output or a caller that repeats the `runReport` steps (all helpers are pure and exported).
- **Existing machine-readable output**: export v5 JSON (one intent, one person, per-stage `credits`, `elapsed_hours`, `multiplier`, `cocomo_hours`; no manual hours, windows or lines). See api-documentation.md.
- **Progress per intent**: not computed anywhere. Inputs: `parseStageWindows(auditText, now?)` (lib.mjs) gives `{stage, start, end}` per started stage; a window with no `STAGE_COMPLETED` or `STAGE_SKIPPED` event is open (in progress); `intents.json` gives `dirName` and `scope`; `rates.mjs` `STAGES` lists 33 stage names in order with manual hours per scope. The stages a scope should run are not known to this tool (AI-DLC's compiled stage graph is outside it), so "x of y stages" needs that list from elsewhere or the `STAGES` table as an approximation.
- **Timeline data**: `reportHtml` receives `windows` (Map of intent to windows) for `timelineChart`; the UI can reuse the same windows.
- **Access constraint**: data sits in `~/.kiro/sessions` and the project's `aidlc/` tree; a browser alone cannot read it. A Node-side step (CLI JSON output or a local server) must feed the React app.
### Key Design Decisions
- Kiro's own records are the credit source; hours saved is an estimate (manual minus actual wall clock).
- Attribution by timestamp, half-open `start <= t < end`; latest-starting window wins; a re-entered stage is a new window and sums per stage name; a skip closes a window.
- Sessions match by project path only; sessions carry no intent, so attribution rests on audit windows.
- Rates replace, never merge: `--rates-file` over project file over built-ins; reserved keys `complexity`, `assistant`, `cocomo`.
- COCOMO is computed once per intent, split by line share; it never feeds saved hours or the headline. Settings are rating names against published tables; `a`, `hours_per_person_month`, `factor`, `factors`, `lines` are free fields.
- Bad rates or adjustments files are refused with a message naming file and field (`{error}` returned, `fail()`), never skipped silently.
- Export carries hours only, no paths or line counts. The HTML page is one self-contained, deterministic file (inline CSS, SVG, small scripts), written through a temp file.
- No dependencies, plain Node ESM; every function takes its folders as input so tests use temp folders.
### Improvement Opportunities
- Return or print `reportModel(...).data` plus windows as JSON (a new action or option) so a UI does not parse text.
- `actions.mjs` (about 950 lines) holds all actions and the combine renderers; `cli.mjs` repeats an option loop per action. A new option or action touches both.
- Hours columns are owned by `reportModel`, `reportText` and `combineHours`; a new figure touches all three.
- `runExport` credits use `now` for open windows while `report` ends them at the audit's last time.
## Interaction Diagrams
```mermaid
sequenceDiagram
  participant U as Person or Kiro
  participant B as bin script and cli.mjs
  participant A as actions.mjs runReport
  participant P as project.mjs
  participant R as rates.mjs
  participant I as intents.mjs
  participant X as explain.mjs
  U->>B: aidlc-stage-credits [report] [--intent n] [--html f]
  B->>A: runReport(startDir, sessionsRoot, options)
  A->>P: findProjectRoot, readActiveSpace, listIntents, readIntentAudits
  A->>R: loadRates(projectDir, ratesFile)
  A->>P: findSessions, readCreditRecords, readFileWrites
  A->>I: attributeIntents, stageSizes, computeHours
  A->>P: loadAdjustments, then applyAdjustments (adjust.mjs)
  A->>I: hoursHeadline, formatIntentsReport, reportModel, reportHtml
  A->>X: explainModel, explainText, explainHtml
  A-->>B: stdout, stderr (warnings), exitCode (page written to the --html file)
  B-->>U: headline, counts line, table and explanation block
```
Text fallback: the person runs the command; `runReport` reads audits, rates, sessions and file writes, attributes credits, computes hours and COCOMO shares, applies adjustments, formats text (and with `--html` writes the page) and returns text, warnings and exit code.
```mermaid
sequenceDiagram
  participant U as Person
  participant A as actions.mjs
  participant F as rates or adjustments file
  U->>A: adjust [--yes] or calibrate [--yes]
  A-->>U: preview or factor table (no --yes: stop, nothing written)
  U->>A: same command with --yes
  A->>F: temp file, rename (writeAdjustments)
  U->>A: report or export
  A-->>U: adjusted and calibrated figures
```
Text fallback: `adjust` and `calibrate` show what they would change and write their file only with `--yes`; `report` and `export` then read it.

# Architecture Analysis

## System Overview
A small local command-line tool, a Kiro skill file, and a React app that is built ahead of time. Layers: the bin script prints and sets the exit code; `cli.mjs` parses arguments; `actions.mjs` runs the seven actions; `project.mjs` reads the project, audit, intents.json, `traceability.json`, the adjustments file, git history and Kiro session files; `lib.mjs`, `intents.mjs`, `complexity.mjs`, `adjust.mjs`, `cocomo.mjs`, `changes.mjs`, `explain.mjs`, `rates.mjs`, `labels.mjs`, `exportfile.mjs`, `html.mjs`, `charts.mjs`, `progress.mjs` and `dashboard.mjs` hold the logic; `assistant.mjs` starts the assistant program. No server, network or database. Writers: `export` (the named file), `--html` (the named page), `dashboard` (the named page), `adjust --yes` (adjustments file), `calibrate --yes` (rates file). `project.mjs` runs `git log` through `execFileSync`; `assistant.mjs` uses `spawnSync` (no shell).

## Architectural Style
Layered functional core with an imperative edge. Evidence: all modules except `project.mjs`, `progress.mjs` `readIntentProgress`, `dashboard.mjs` `readBundle`, `rates.mjs` `loadRates` and the `actions.mjs` writers do no file access; `actions.mjs` returns `{stdout, stderr, exitCode}` and never prints; only `bin/aidlc-stage-credits.mjs` prints and ends the process, and it is the only place that names the Kiro folder (`join(homedir(), '.kiro', 'sessions')`, line 11). Rendering is shared through models: `reportModel` (intents.mjs) builds head/body/footnote/data once for text and HTML; `explainModel` (explain.mjs) builds the block once for text (`explainText`) and HTML (`explainHtml`). `collectReportRun` (actions.mjs, line 168) is the shared pipeline of `report`, `dashboard`; `export` (`collectRun` line 111, `reportText`) and `combine` (`combineHours`, `combineHtml`) have their own.

## Component Relationships
```mermaid
flowchart LR
  Skill[SKILL.md] -->|instructs Kiro| Bin[bin/aidlc-stage-credits.mjs]
  Bin -->|sessionsRoot = ~/.kiro/sessions| Cli[cli.mjs main]
  Cli --> Act[actions.mjs]
  Act --> Proj[project.mjs]
  Act --> Ints[intents.mjs]
  Act --> Rates[rates.mjs]
  Act --> Expl[explain.mjs]
  Act --> Dash[dashboard.mjs]
  Act --> Prog[progress.mjs]
  Act --> Exp[exportfile.mjs]
  Act --> Html[html.mjs]
  Act --> Charts[charts.mjs]
  Proj --> Lib[lib.mjs]
  Ints --> Lib
  Ints --> Rates
  Ints --> Coco[cocomo.mjs]
  Ints --> Html
  Ints --> Charts
  Expl --> Coco
  Expl --> Html
  Expl --> Labels[labels.mjs]
  Rates --> Coco
  Dash -->|reads| Dist[(dashboard/dist app.js app.css, committed)]
  App[dashboard-app React source] -->|npm run build| Dist
  Dash -->|embeds JSON incl. explanationHtml| App
  Proj -->|reads| Sessions[(~/.kiro/sessions)]
  Proj -->|reads| Audit[(intents/INTENT/audit/*.md, aidlc-state.md, intents.json)]
  Rates -->|reads| RatesFile[(aidlc/stage-credits-rates.json or --rates-file)]
  Act -->|writes named file| Out[(report.html, dashboard.html, export file)]
```
Text fallback: the skill tells Kiro to run the bin script; it calls `cli.mjs`, then `actions.mjs`. Actions use `project.mjs` to read project data, `rates.mjs` to load rates, `intents.mjs` to attribute credits and compute hours, `explain.mjs` for the block, and `html.mjs`, `charts.mjs` or `dashboard.mjs` to render. The dashboard page inlines the committed `dashboard/dist` bundle and the JSON data. Import list: dependencies.md.

## Data Flow
1. `report` and `dashboard` (`collectReportRun`): `findProjectRoot`, `readActiveSpace`, `listIntents`, optional `--intent` filter, `readIntentAudits`, `loadRates`, `findSessions`, `readCreditRecords`, `attributeIntents`, `levelOfIntent` per intent, `stageSizes` (gross or net lines per `cocomo.lines`), `computeHours` (rows `{intent, scope, level, stage, manual, actual, saved, noRate, cocomo}`), `adjustHours` (adds `multiplier, clamped, adjManual, adjSaved`), `hoursHeadline`, then `explainModel` with `{kind, hoursSource {kind, builtInHours}, limits, cocomo, adjustments, rows, rates, stageRows}`. `runReport` prints headline, counts, `formatIntentsReport` and `explainText`; with `--html` the `reportModel` goes through `reportHtml` with `explainHtml`. `runDashboard` builds `buildDashboardData` (adds per-intent progress from `readIntentProgress`, `scope`, `level`, `description` from `PRODUCT.md`, `money`, `explanationHtml`) and `dashboardPage`.
2. Usage path (credits): Kiro `messages.jsonl` line with `payload.type = usage_summary` -> `parseCreditRecords` -> `{timestamp, credits}` (credits = sum of `promptTurnSummaries[].usage` where `unit = credit`) -> `attributeIntents(audits, records)` (all intents together: a record goes to the window with `start <= t < end`, the latest-starting window wins, else `outside any stage` once) or `attribute(windows, records)` (one intent, used by `export`) -> `totals {rows|stages, outside, total}`. The session set is chosen by `findSessions(sessionsRoot, projectRoot)`: a session counts when `workspacePaths` or `rootPaths` of its `session.json` contain the project root. Nothing in this path carries a source name, a token count or a price.
3. `export` (`collectRun`): ACTIVE intent only; same hours path; `buildExport` (v5); stdout is `reportText`; no explanation block. Uses `now` for open windows.
4. `combine`: `parseExport` per file (v1 to v5), newest per (person, intent), `combineHours` recomputes manual hours from the rates in effect on this machine and each export's scope and level, cocomo from exported `cocomo_hours`; credits per stage and person from the export's `credits`; the block is built with `kind: 'combine'` (no limits, no COCOMO settings) and is omitted when no export has hours.
5. `artifacts` and `adjust`: `collectStageEvidence` per intent and stage; `runAdjust` adds assistant prompt, reply check, merge and `writeAdjustments`.
6. `calibrate`: same reads as `report`; per scope `factor = sum(manual) / sum(cocomo)`; table printed; with `--yes` merges `cocomo.factors` into the rates file in effect.
7. COCOMO size path: Kiro `tool_call` of `fs_write|str_replace|fs_append` -> `parseFileWrites` -> `readFileWrites` (also `sub-executions/*.jsonl`) -> `stageSizes` -> `allocateCocomo`.
8. The rate table path: `loadRates` returns `rates`, `source`, `kind`, `limits`, `cocomo`, `money`, `builtInHours`; since intent hours-explanation `rates` and `stageRows` also reach `explainModel`, which builds the per-scope tables (`hoursTable`).

## Key Design Decisions
- Kiro's own records are the credit source; hours saved is an estimate (manual minus actual, with waiting time removed).
- Attribution by timestamp, half-open `start <= t < end`; latest-starting window wins; a re-entered stage is a new window and sums per stage name; a skip closes a window. The window source (the audit markdown) is independent of the usage source, so a second usage source reuses the same windows.
- Rates replace, never merge: `--rates-file` over project file over built-ins; reserved keys `complexity`, `assistant`, `cocomo`, `money`; a file with only reserved keys keeps the built-in hours (`builtInHours`).
- COCOMO is computed once per intent, split by line share; it never feeds saved hours or the headline.
- Bad rates or adjustments files are refused with a message naming file and field, never skipped silently.
- Pages are single, deterministic files (inline CSS, SVG or the inlined React bundle); the dashboard has no date of its own. The explanation HTML is built by the command with escaped text and shown by the app through `dangerouslySetInnerHTML`.
- The tool has no dependencies; the React app lives in a separate package (`dashboard/`) whose build output `dist/` is committed.
- Export files are versioned (v1 to v5); a reader accepts every older version, refuses a newer one, and an export holds no paths, file names, line counts, commit hashes, session ids, project names or prompts.

## Seams for a second usage source (facts from this scan)
- Input: only `bin` knows the Kiro folder; `cli.main(argv, env)` takes `env.sessionsRoot` and passes it to every action that reads usage.
- Reading: `project.mjs` `findSessions`, `readCreditRecords`, `readFileWrites` and `lib.mjs` `parseCreditRecords`, `selectSessions` are Kiro-shaped; the actions also treat a missing Kiro folder or no matching session as an error (`No Kiro data found`, `No Kiro sessions found`).
- Attribution: `attributeIntents` and `attribute` add one number per record; the sums are `rows[].credits`, `outside`, `total`.
- Output: `reportModel` fixes seven figure columns; `formatReport` and `formatIntentsReport` print one `credits` column; `combineSectionText` prints `credits` per stage and person; `exportfile.mjs` writes `credits`; `dashboard.mjs` writes `credits`, `outside`, `money.creditsCost`; the app prints "Kiro credits".
- Price: `money.credit_cost` is the only price; it applies to Kiro credits.

## Improvement Opportunities
- Hour labels were moved into `labels.mjs`; the word "credits" and the name "Kiro" are still literals in about ten source places, so a second source touches them all.
- `actions.mjs` (1,085 lines) holds all actions and the combine renderers; `cli.mjs` repeats an option loop per action.
- Hours columns are owned by `reportModel`, `reportText` and `combineHours`; a new figure touches all three.
- `runExport` credits use `now` for open windows while `report` ends them at the audit's last time.
- Three test files each carry their own Kiro record builder.

## Interaction Diagrams
```mermaid
sequenceDiagram
  participant U as Person or Kiro
  participant B as bin
  participant A as actions.mjs
  participant P as project.mjs
  participant L as lib.mjs
  participant I as intents.mjs
  participant R as rates.mjs
  U->>B: report
  B->>A: main(argv, {cwd, sessionsRoot})
  A->>R: loadRates(projectDir, ratesFile)
  A->>P: listIntents, readIntentAudits
  A->>P: findSessions(sessionsRoot, root), readCreditRecords
  P->>L: parseCreditRecords(messages.jsonl text)
  L-->>P: records {timestamp, credits}
  A->>I: attributeIntents(audits, records)
  I->>L: parseStageWindows(audit text)
  I-->>A: rows, outside, total
  A->>I: computeHours, reportModel, formatIntentsReport
  A-->>U: stdout, warnings, exit code
```
Text fallback: the action loads the rates and the intents, finds the Kiro sessions of the project, parses the usage records, attributes them to the stage windows of every intent, computes hours and prints the table.
```mermaid
sequenceDiagram
  participant U as Person
  participant A as actions.mjs
  participant E as exportfile.mjs
  participant F as export file
  U->>A: export file.json --person Ana
  A->>A: collectRun (active intent, attribute, hours)
  A->>E: buildExport (v5), serializeExport
  A->>F: write (refuse existing without --force)
  U->>A: combine a.json b.csv
  A->>E: parseExport each file (v1 to v5)
  A->>A: newest per person and intent, combineHours, combineHtml
  A-->>U: per-intent credits table, hours table, optional page
```
Text fallback: `export` writes one file per person and intent; `combine` reads several, keeps the newest per person and intent, recomputes the manual hours from the local rates and prints the team report.
```mermaid
sequenceDiagram
  participant U as Person
  participant A as actions.mjs
  participant F as rates or adjustments file
  U->>A: adjust [--yes] or calibrate [--yes]
  A-->>U: preview or factor table (no --yes: nothing written)
  U->>A: same command with --yes
  A->>F: temp file, rename
  U->>A: report or dashboard
  A-->>U: adjusted and calibrated figures
```
Text fallback: `adjust` and `calibrate` write their file only with `--yes`; `report` and `dashboard` then read it.

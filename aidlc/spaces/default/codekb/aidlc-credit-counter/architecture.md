## Architecture Analysis

### System Overview
A small local command-line tool, a Kiro skill file, and a React app that is built ahead of time. Layers: the bin script prints and sets the exit code; `cli.mjs` parses arguments; `actions.mjs` runs the seven actions; `project.mjs` reads the project, audit, intents.json, `traceability.json`, the adjustments file, git history and Kiro session files; `lib.mjs`, `intents.mjs`, `complexity.mjs`, `adjust.mjs`, `cocomo.mjs`, `changes.mjs`, `explain.mjs`, `rates.mjs`, `exportfile.mjs`, `html.mjs`, `charts.mjs`, `progress.mjs` and `dashboard.mjs` hold the logic; `assistant.mjs` starts the assistant program. No server, network or database. Writers: `export` (the named file), `--html` (the named page), `dashboard` (the named page), `adjust --yes` (adjustments file), `calibrate --yes` (rates file). `project.mjs` runs `git log` through `execFileSync`; `assistant.mjs` uses `spawnSync` (no shell).

### Architectural Style
Layered functional core with an imperative edge. Evidence: all modules except `project.mjs`, `progress.mjs` `readIntentProgress`, `dashboard.mjs` `readBundle`, `rates.mjs` `loadRates` and the `actions.mjs` writers do no file access; `actions.mjs` returns `{stdout, stderr, exitCode}` and never prints; only `bin/aidlc-stage-credits.mjs` prints and ends the process. Rendering is shared through models: `reportModel` (intents.mjs) builds head/body/footnote/data once for text and HTML; `explainModel` (explain.mjs) builds the block once for text (`explainText`) and HTML (`explainHtml`). `collectReportRun` (actions.mjs) is the shared pipeline of `report` and `dashboard`; `export` (`collectRun`/`reportText`) and `combine` (`combineHours`, `combineHtml`) have their own.

### Component Relationships
```mermaid
flowchart LR
  Skill[SKILL.md] -->|instructs Kiro| Bin[bin/aidlc-stage-credits.mjs]
  Bin --> Cli[cli.mjs main]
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
  Ints --> Rates
  Ints --> Coco[cocomo.mjs]
  Ints --> Html
  Ints --> Charts
  Expl --> Coco
  Expl --> Html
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

### Data Flow
1. `report` and `dashboard` (`collectReportRun`): `findProjectRoot`, `readActiveSpace`, `listIntents`, optional `--intent` filter, `readIntentAudits`, `loadRates`, `findSessions`, `readCreditRecords`, `attributeIntents`, `levelOfIntent` per intent, `stageSizes` (gross or net lines per `cocomo.lines`), `computeHours` (rows `{intent, scope, level, stage, manual, actual, saved, noRate, cocomo}`), `adjustHours` (adds `multiplier, clamped, adjManual, adjSaved`), `hoursHeadline`, then `explainModel` with `{kind, hoursSource {kind, builtInHours}, limits, cocomo, adjustments, rows}`. `runReport` prints headline, counts, `formatIntentsReport` and `explainText`; with `--html` the `reportModel` goes through `reportHtml` with `explainHtml`. `runDashboard` builds `buildDashboardData` (adds per-intent progress from `readIntentProgress`, `scope`, `level`, `explanationHtml`) and `dashboardPage`.
2. `export` (`collectRun`): ACTIVE intent only; same hours path; `buildExport` (v5); stdout is `reportText`; no explanation block.
3. `combine`: `parseExport` per file (v1 to v5), newest per (person, intent), `combineHours` recomputes manual hours from the rates in effect on this machine and each export's scope and level, cocomo from exported `cocomo_hours`; the block is built with `kind: 'combine'` (no limits, no COCOMO settings) and is omitted when no export has hours.
4. `artifacts` and `adjust`: `collectStageEvidence` per intent and stage; `runAdjust` adds assistant prompt, reply check, merge and `writeAdjustments`.
5. `calibrate`: same reads as `report`; per scope `factor = sum(manual) / sum(cocomo)`; table printed; with `--yes` merges `cocomo.factors` into the rates file in effect.
6. COCOMO size path: Kiro `tool_call` of `fs_write|str_replace|fs_append` -> `parseFileWrites` -> `readFileWrites` -> `stageSizes` -> `allocateCocomo`.
7. The rate table path: `loadRates` returns `rates` (per scope: `default`, `stages`, `levels.small|large`), `source`, `kind`, `limits`, `cocomo`, `builtInHours`; today only `kind`, `builtInHours`, `limits` and `cocomo` reach `explainModel`; `rates` and the intent's scope do not (see api-documentation.md).

### Key Design Decisions
- Kiro's own records are the credit source; hours saved is an estimate (manual minus actual wall clock).
- Attribution by timestamp, half-open `start <= t < end`; latest-starting window wins; a re-entered stage is a new window and sums per stage name; a skip closes a window.
- Rates replace, never merge: `--rates-file` over project file over built-ins; reserved keys `complexity`, `assistant`, `cocomo`; a file with only reserved keys keeps the built-in hours (`builtInHours`).
- COCOMO is computed once per intent, split by line share; it never feeds saved hours or the headline.
- Bad rates or adjustments files are refused with a message naming file and field, never skipped silently.
- Pages are single, deterministic files (inline CSS, SVG or the inlined React bundle); the dashboard has no date of its own. The explanation HTML is built by the command with escaped text and shown by the app through `dangerouslySetInnerHTML`.
- The tool has no dependencies; the React app lives in a separate package (`dashboard/`) whose build output `dist/` is committed.

### Improvement Opportunities
- Hour labels are literals in `explain.mjs`, `intents.mjs`, `actions.mjs` and the app; one shared label set would keep text, page and dashboard in step.
- `actions.mjs` (about 1,060 lines) holds all actions and the combine renderers; `cli.mjs` repeats an option loop per action.
- Hours columns are owned by `reportModel`, `reportText` and `combineHours`; a new figure touches all three.
- `runExport` credits use `now` for open windows while `report` ends them at the audit's last time.

## Interaction Diagrams
```mermaid
sequenceDiagram
  participant U as Person or Kiro
  participant A as actions.mjs
  participant R as rates.mjs
  participant I as intents.mjs
  participant X as explain.mjs
  participant D as dashboard.mjs
  U->>A: report [--html f] or dashboard f
  A->>R: loadRates(projectDir, ratesFile)
  R-->>A: rates, source, kind, limits, cocomo, builtInHours
  A->>I: attributeIntents, stageSizes, computeHours
  A->>A: adjustHours, hoursHeadline
  A->>X: explainModel(kind, hoursSource, limits, cocomo, adjustments, rows)
  X-->>A: explainText or explainHtml
  A->>I: formatIntentsReport, reportModel, reportHtml
  A->>D: buildDashboardData (explanationHtml), dashboardPage
  A-->>U: stdout, warnings, exit code, named file
```
Text fallback: the action loads the rates, attributes credits, computes and adjusts hours, builds the explanation model and renders it as text (report stdout), as a page section (`--html`) or as the `explanationHtml` string of the dashboard data.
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

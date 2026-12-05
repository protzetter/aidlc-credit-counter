## Architecture Analysis
### System Overview
A small local, read-only command-line tool plus a Kiro skill file. Layers: a bin script prints and sets the exit code; `cli.mjs` parses arguments; `actions.mjs` runs the three actions; `project.mjs` reads the project, audit, intents.json, `traceability.json` and Kiro files; `lib.mjs`, `intents.mjs`, `complexity.mjs`, `rates.mjs` (except its file read) and `exportfile.mjs` hold the logic. No server, network or database. Only `export` writes a file, the one the person names.
### Architectural Style
Layered functional core with an imperative edge. Evidence: `lib.mjs`, `intents.mjs`, `complexity.mjs` and `exportfile.mjs` do no file access; `project.mjs` and `rates.mjs` (`loadRates`) are the only readers (read-only); `actions.mjs` returns `{stdout, stderr, exitCode}` and never prints or exits; only `bin/aidlc-stage-credits.mjs` prints and ends the process (BR6.3). Everything is synchronous.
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
  Act --> Cx[complexity.mjs]
  Exp --> Lib
  Ints --> Lib
  Ints --> Rates
  Proj --> Lib
  Proj --> Rates
  Rates --> Cx
  Proj -->|reads| Sessions[(~/.kiro/sessions)]
  Proj -->|reads| Audit[(intents/INTENT/audit/*.md)]
  Proj -->|reads| IntentsJson[(intents.json dirName, scope)]
  Proj -->|reads| Trace[(INTENT/inception/requirements-analysis/traceability.json)]
  Rates -->|reads| RatesFile[(aidlc/stage-credits-rates.json or --rates-file)]
  Act -->|export only writes| File[(file.json or file.csv)]
  Act -->|combine reads| File
```
Text fallback: the skill tells Kiro to run the bin script; it calls `cli.mjs`, which calls `actions.mjs`. Actions use `project.mjs` to read the space, intents, scopes, audit files, the requirement-ID file and Kiro sessions, `rates.mjs` to load rates and complexity limits and to resolve manual hours, `complexity.mjs` to turn windows and ID count into a level, `lib.mjs` and `intents.mjs` to parse, attribute and compute hours, and `exportfile.mjs` to build and read export files. `export` writes one file; `combine` reads export files.
### Data Flow
1. `report` (`runReport`): `findProjectRoot`, `readActiveSpace`, `listIntents`, optional `--intent` filter, `readIntentAudits`, `loadRates` (rates plus complexity limits), `findSessions`, `readCreditRecords`, `attributeIntents` (credits across all selected intents in one window pool), `levelOfIntent` per intent (`readRequirementIdCount` then `levelFor(complexityPoints(windows, ids), limits)`; null when no IDs), `computeHours(audits, readIntentScopes, rates, levels)`, then `hoursHeadline` and `formatIntentsReport(totals, hours)`.
2. `export` (`collectRun`): the ACTIVE intent only: `readActiveIntent`, `readAudit`, `parseStageWindows(audit, now)`, `attribute`, `levelOfIntent`, `computeHours` for one intent, `stageElapsedHours`, then `buildExport` (v3: scope, complexity level, per-stage `elapsed_hours`; manual hours are NOT stored) and `serializeExport`; stdout is `reportText` (headline, `Intent: <name> (<level>)`, single-intent credits table, hours line).
3. `combine`: `parseExport` per file (v1, v2 and v3), newest export per (person, intent), one credits section per intent, then `combineHours` recomputes manual hours from the rates in effect, each v2+ export's scope and each v3 export's level; v1 exports are left out of the hours figures.
Manual hours for a stage come only from `resolveHours(rates, scope, stage, level)`. The only artifact content read to decide them is the length of `ids` in `traceability.json`; the stage windows decide actual hours and the distinct-stage count.
### Key Design Decisions
- Kiro's own records are the credit source (not an estimate); hours saved is explicitly an estimate (manual minus actual wall clock).
- Attribution by timestamp, half-open `start <= t < end`; the latest-starting window wins; a re-entered stage is a new window and sums per stage name.
- Session matching by project path only; sessions carry no intent, so intent attribution rests entirely on the audit windows.
- Rates replace, never merge: `--rates-file` over project file over built-ins; a level missing from a file falls back to the medium chain; limits come with the same file (`complexity` key) else `DEFAULT_LIMITS`.
- Export carries scope, level and elapsed hours (v3) so `combine` can compute hours without the other person's project; manual hours are derived at combine time from current rates (hours only, NFR5).
- No dependencies, plain Node ESM; every function takes its folders as input so tests use temp folders.
### Improvement Opportunities
- A content-based adjustment per stage needs: a reader for a stage's artifact in `project.mjs` (the `readRequirementIdCount` pattern), a pure adjustment step applied to the `resolveHours` figure inside `computeHours` (rows keep the rate-table figure beside the adjusted one), an injected provider (default none) so tests stay offline and no dependency is added, and a place in the export for the adjusted figure (v4) because `combine` cannot recompute it. Details and risks: code-quality-assessment.md.
- `collectRun` and `runReport` both use the no-`now` windows for hours but `export` credits use `now`; the two credit paths can differ for an open window.
## Interaction Diagrams
```mermaid
sequenceDiagram
  participant U as Person or Kiro
  participant B as bin script and cli.mjs
  participant A as actions.mjs
  participant P as project.mjs
  participant R as rates.mjs
  participant C as complexity.mjs
  participant I as intents.mjs
  U->>B: aidlc-stage-credits [report] [--intent n] [--rates-file f]
  B->>A: runReport(startDir, sessionsRoot, intents, ratesFile)
  A->>P: findProjectRoot, readActiveSpace, listIntents
  A->>P: readIntentAudits(selected)
  A->>R: loadRates(projectDir, ratesFile) rates and limits
  A->>P: findSessions, readCreditRecords
  A->>I: attributeIntents(audits, records)
  A->>P: readRequirementIdCount per intent
  A->>C: complexityPoints, levelFor(points, limits)
  A->>P: readIntentScopes
  A->>I: computeHours(audits, scopes, rates, levels)
  I->>R: resolveHours(rates, scope, stage, level)
  A->>I: hoursHeadline, formatIntentsReport(totals, hours)
  A-->>B: stdout, stderr (warnings), exitCode
  B-->>U: headline, header line and table, or error message
```
Text fallback: the person runs the command; the CLI layer calls `runReport`, which finds the project, reads audits, rates, sessions, requirement-ID counts and scopes, attributes credits, derives each intent's level, computes manual, actual and saved hours per intent and stage, formats the headline and table and returns text, warnings and exit code.
```mermaid
sequenceDiagram
  participant U as Person
  participant A as actions.mjs
  participant E as exportfile.mjs
  U->>A: export out.json --person ana
  A->>A: collectRun (active intent, attribute, level, computeHours)
  A->>E: buildExport(person, intent, scope, complexity, elapsed, totals)
  A->>E: serializeExport(json or csv)
  A-->>U: report text and file written
  U->>A: combine a.json b.csv
  A->>E: parseExport per file (skip bad files, exit 2)
  A->>A: keep newest per person and intent, group by intent
  A->>A: combineHours (rates x export scope and level; v1 left out)
  A-->>U: credits section per intent, hours block
```
Text fallback: export runs the single-intent run, builds the v3 export object (scope, level and elapsed hours per stage) and writes JSON or CSV; combine parses each file, drops unusable ones (including a `format_version` above 3) with a warning, keeps the newest export per person and intent, prints one credits section per intent and an hours block.

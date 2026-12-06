## Architecture Analysis
### System Overview
A small local, read-only command-line tool plus a Kiro skill file. Layers: a bin script prints and sets the exit code; `cli.mjs` parses arguments; `actions.mjs` runs the four actions; `project.mjs` reads the project, audit, intents.json, `traceability.json`, the adjustments file, git history, Kiro session files (credits and file writes); `lib.mjs`, `intents.mjs`, `complexity.mjs`, `adjust.mjs`, `changes.mjs`, `rates.mjs` (except its file read) and `exportfile.mjs` hold the logic. No server, network or database. Only `export` writes a file, the one the person names. `project.mjs` runs `git log` through `execFileSync` (fixed arguments, no shell).
### Architectural Style
Layered functional core with an imperative edge. Evidence: `lib.mjs`, `intents.mjs`, `complexity.mjs`, `adjust.mjs`, `changes.mjs` and `exportfile.mjs` do no file access; `project.mjs` and `rates.mjs` (`loadRates`) are the only readers; `actions.mjs` returns `{stdout, stderr, exitCode}` and never prints or exits; only `bin/aidlc-stage-credits.mjs` prints and ends the process (BR6.3). Everything is synchronous.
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
  Act --> Adj[adjust.mjs]
  Act --> Chg[changes.mjs]
  Exp --> Lib
  Ints --> Lib
  Ints --> Rates
  Proj --> Lib
  Proj --> Rates
  Proj --> Adj
  Proj --> Chg
  Rates --> Cx
  Proj -->|reads| Sessions[(~/.kiro/sessions messages.jsonl and sub-executions)]
  Proj -->|reads| Audit[(intents/INTENT/audit/*.md)]
  Proj -->|reads| IntentsJson[(intents.json dirName, scope)]
  Proj -->|reads| Trace[(INTENT/inception/requirements-analysis/traceability.json)]
  Proj -->|git log| Git[(project git history)]
  Proj -->|reads| AdjFile[(aidlc/stage-credits-adjustments.json or --adjust-file)]
  Rates -->|reads| RatesFile[(aidlc/stage-credits-rates.json or --rates-file)]
  Act -->|export only writes| File[(file.json or file.csv)]
  Act -->|combine reads| File
```
Text fallback: the skill tells Kiro to run the bin script; it calls `cli.mjs`, which calls `actions.mjs`. Actions use `project.mjs` to read the space, intents, scopes, audit files, the requirement-ID file, the adjustments file, git history and Kiro sessions; `rates.mjs` loads rates and resolves manual hours; `complexity.mjs` turns windows and ID count into a level; `lib.mjs` and `intents.mjs` parse, attribute and compute hours; `adjust.mjs` parses and applies multipliers; `changes.mjs` finds what a stage wrote and committed; `exportfile.mjs` builds and reads export files. `export` writes one file; `combine` reads export files.
### Data Flow
1. `report` (`runReport`): `findProjectRoot`, `readActiveSpace`, `listIntents`, optional `--intent` filter, `readIntentAudits`, `loadRates`, `findSessions`, `readCreditRecords`, `attributeIntents`, `levelOfIntent` per intent, `computeHours(audits, readIntentScopes, rates, levels)`, then `adjustHours` (private in actions.mjs: `--no-llm-adjust` gives multiplier 1, else `loadAdjustments` then `applyAdjustments(hours, adjustments, listIntents)`), then `hoursHeadline` and `formatIntentsReport(totals, hours)`; adjustment warnings go to stderr.
2. `export` (`collectRun`): the ACTIVE intent only; same hours path with `adjustHours`; then `buildExport` (v4: scope, level, per-stage `elapsed_hours` and `multiplier`; manual hours are NOT stored) and `serializeExport`; stdout is `reportText`.
3. `combine`: `parseExport` per file (v1 to v4), newest export per (person, intent), `combineHours` recomputes manual hours from current rates, scope and level and multiplies by each stage's exported multiplier (1 with `--no-llm-adjust` or for v1 to v3). `combine` has no `--adjust-file`.
4. `artifacts` (`runArtifacts`): per stage window of the active (or named) intent: `stageArtifactFiles`, `commitsBetween` over `readGitHistory`, `changedFilesInWindows` over `readFileWrites`, `locateChanges`. Read-only; git or session problems are stderr warnings.
Adjustment multipliers come ONLY from the adjustments JSON file, written by hand by Kiro (SKILL.md procedure) after reading `artifacts` output; nothing in the code derives a multiplier.
### Key Design Decisions
- Kiro's own records are the credit source (not an estimate); hours saved is explicitly an estimate (manual minus actual wall clock).
- Attribution by timestamp, half-open `start <= t < end`; the latest-starting window wins; a re-entered stage is a new window and sums per stage name; a skip closes a window like a completion.
- Session matching by project path only; sessions carry no intent, so intent attribution rests entirely on the audit windows.
- Rates replace, never merge: `--rates-file` over project file over built-ins. Adjustments file likewise: `--adjust-file` over the project file; a missing project file means no adjustments, a missing explicit file is an error.
- The tool never judges content: the multiplier is a human or LLM judgment kept in a file, clamped 0.25 to 4.0, with `basis` read and dropped (never exported).
- Export carries scope, level, elapsed hours and multiplier (v4) so `combine` can compute hours without the other person's project.
- No dependencies, plain Node ESM; every function takes its folders as input so tests use temp folders.
### Improvement Opportunities
- A built-in way to compute multipliers (the `adjust` option) would sit in `adjustHours`/`applyAdjustments` seams: a pure function from per-stage change data (the same data `runArtifacts` assembles) to a multiplier, fed into `applyAdjustments` in place of or merged with the file entries; the existing file would still need to win over a computed value. Details and risks: code-quality-assessment.md.
- `runExport` credits use `now` for open windows while `report` ends them at the audit's last time; hours always use the no-`now` windows.
- `runArtifacts` assembles per-stage data inline inside the formatter; extracting it would let another action reuse it.
## Interaction Diagrams
```mermaid
sequenceDiagram
  participant U as Person or Kiro
  participant B as bin script and cli.mjs
  participant A as actions.mjs
  participant P as project.mjs
  participant R as rates.mjs
  participant I as intents.mjs
  participant J as adjust.mjs
  U->>B: aidlc-stage-credits [report] [--intent n] [--rates-file f] [--adjust-file f] [--no-llm-adjust]
  B->>A: runReport(startDir, sessionsRoot, intents, ratesFile, adjustFile, noAdjust)
  A->>P: findProjectRoot, readActiveSpace, listIntents, readIntentAudits
  A->>R: loadRates(projectDir, ratesFile)
  A->>P: findSessions, readCreditRecords
  A->>I: attributeIntents(audits, records)
  A->>I: computeHours(audits, scopes, rates, levels)
  I->>R: resolveHours(rates, scope, stage, level)
  A->>P: loadAdjustments(projectDir, adjustFile)
  A->>J: applyAdjustments(hours, adjustments, knownIntents)
  A->>I: hoursHeadline, formatIntentsReport(totals, hours)
  A-->>B: stdout, stderr (warnings), exitCode
  B-->>U: headline, header line and table, or error message
```
Text fallback: the person runs the command; the CLI layer calls `runReport`, which reads audits, rates, sessions, scopes and requirement-ID counts, attributes credits, computes manual, actual and saved hours, loads the adjustments file and applies its multipliers, formats headline and table and returns text, warnings and exit code.
```mermaid
sequenceDiagram
  participant K as Kiro (judge, on request)
  participant A as actions.mjs
  participant F as adjustments file
  participant E as exportfile.mjs
  K->>A: aidlc-stage-credits artifacts [--intent n]
  A-->>K: per stage: files, changed files, commits, changes committed later, not committed
  K->>K: read the files and diffs, judge one multiplier per stage (SKILL.md)
  K->>F: write aidlc/stage-credits-adjustments.json
  K->>A: aidlc-stage-credits (report) shows adj manual h and adj saved h
  K->>A: export out.json --person ana
  A->>E: buildExport(... multiplier per stage), serializeExport
  A-->>K: report text and file written
  K->>A: combine a.json b.csv
  A->>A: combineHours (rates x scope and level x exported multiplier)
```
Text fallback: today the adjustment is a two-step, human-in-the-loop flow: Kiro reads the `artifacts` listing and the underlying files and diffs, writes the adjustments JSON by hand, then reruns `report`; `export` stores the multiplier per stage and `combine` applies it.

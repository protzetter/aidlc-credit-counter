## Architecture Analysis
### System Overview
A small local command-line tool plus a Kiro skill file. Layers: a bin script prints and sets the exit code; `cli.mjs` parses arguments; `actions.mjs` runs the five actions; `project.mjs` reads the project, audit, intents.json, `traceability.json`, the adjustments file, git history, Kiro session files (credits and file writes); `lib.mjs`, `intents.mjs`, `complexity.mjs`, `adjust.mjs`, `changes.mjs`, `rates.mjs` (except its file read) and `exportfile.mjs` hold the logic; `assistant.mjs` splits the assistant command, builds the prompt and starts the program. No server, network or database. Only `export` writes the file the person names and `adjust --yes` writes the adjustments file. `project.mjs` runs `git log` through `execFileSync`; `assistant.mjs` runs the assistant through `spawnSync` (no shell).
### Architectural Style
Layered functional core with an imperative edge. Evidence: `lib.mjs`, `intents.mjs`, `complexity.mjs`, `adjust.mjs`, `changes.mjs` and `exportfile.mjs` do no file access; `project.mjs` and `rates.mjs` (`loadRates`) are the readers; `actions.mjs` returns `{stdout, stderr, exitCode}` and never prints or exits; only `bin/aidlc-stage-credits.mjs` prints and ends the process (BR6.3). Everything is synchronous.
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
  Act --> Asst[assistant.mjs]
  Asst --> Adj
  Exp --> Lib
  Ints --> Lib
  Ints --> Rates
  Ints --> Adj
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
  Proj -->|reads and writes| AdjFile[(aidlc/stage-credits-adjustments.json or --adjust-file)]
  Rates -->|reads| RatesFile[(aidlc/stage-credits-rates.json or --rates-file)]
  Asst -->|stdin prompt, stdout reply| Prog[(assistant program)]
  Act -->|export only writes| File[(file.json or file.csv)]
  Act -->|combine reads| File
```
Text fallback: the skill tells Kiro to run the bin script; it calls `cli.mjs`, which calls `actions.mjs`. Actions use `project.mjs` to read the space, intents, scopes, audit files, the requirement-ID file, the adjustments file, git history and Kiro sessions; `rates.mjs` loads rates and resolves manual hours; `complexity.mjs` turns windows and ID count into a level; `lib.mjs` and `intents.mjs` parse, attribute and compute hours; `adjust.mjs` parses and applies multipliers; `changes.mjs` finds what a stage wrote and committed; `assistant.mjs` talks to the assistant for `adjust`; `exportfile.mjs` builds and reads export files.
### Data Flow
1. `report` (`runReport`): `findProjectRoot`, `readActiveSpace`, `listIntents`, optional `--intent` filter, `readIntentAudits`, `loadRates`, `findSessions`, `readCreditRecords`, `attributeIntents`, `levelOfIntent` per intent, `computeHours(audits, readIntentScopes, rates, levels)` (rows `{intent, scope, level, stage, manual, actual, saved, noRate}`), then `adjustHours` (private: `--no-llm-adjust` gives multiplier 1, else `loadAdjustments` then `applyAdjustments`; rows gain `multiplier, clamped, adjManual, adjSaved`), then `hoursHeadline` and `formatIntentsReport(totals, hours)` (`formatWithHours`: columns credits, manual h, actual h, saved h, adj manual h, adj saved h). Warnings go to stderr. Report reads session credit records only, not file writes.
2. `export` (`collectRun`): the ACTIVE intent only; same hours path; `buildExport` (v4: scope, level, per-stage `elapsed_hours` and `multiplier`; manual hours are NOT stored) and `serializeExport`; stdout is `reportText` (headline, intent line, credits table, one hours totals line).
3. `combine`: `parseExport` per file (v1 to v4), newest export per (person, intent), `combineHours` recomputes manual hours from current rates, scope and level and multiplies by each stage's exported multiplier (1 with `--no-llm-adjust` or for v1 to v3), prints its own table and `hoursHeadline`. `combine` has no session folder and no `--adjust-file`; it sees only what an export file holds.
4. `artifacts` and `adjust`: `collectStageEvidence` (private in actions.mjs) per intent and stage window: `stageArtifactFiles`, `commitsBetween` over `readGitHistory`, `changedFilesInWindows` over `readFileWrites` (per path `{writes, added, removed}`), `locateChanges`. `runArtifacts` formats it; `runAdjust` adds the rate-table hours, `buildPrompt`, `runAssistant`, `extractReply`, `mergeAdjustments`, `serializeAdjustments`, `writeAdjustments` (temp file then rename).
Adjustment multipliers come from the adjustments JSON file (written by `adjust` or by hand); nothing derives one inside `report`, `export` or `combine`.
### Key Design Decisions
- Kiro's own records are the credit source (not an estimate); hours saved is explicitly an estimate (manual minus actual wall clock).
- Attribution by timestamp, half-open `start <= t < end`; the latest-starting window wins; a re-entered stage is a new window and sums per stage name; a skip closes a window like a completion.
- Session matching by project path only; sessions carry no intent, so intent attribution rests entirely on the audit windows.
- Rates replace, never merge: `--rates-file` over project file over built-ins. The rates file reserves the top-level keys `complexity` and `assistant`; every other top-level key is a scope. Adjustments file likewise: `--adjust-file` over the project file; a missing project file means no adjustments, a missing explicit file is an error.
- Bad rates or adjustments files are refused with a message naming file, scope or intent and field (`{error}` returned, `fail()` in actions, exit 1); nothing is skipped silently.
- The tool never judges content itself: the multiplier is an assistant or human judgment kept in a file, clamped 0.25 to 4.0, with `basis` read and dropped (never exported).
- Export carries scope, level, elapsed hours and multiplier (v4) so `combine` can compute hours without the other person's project. Hours only, no paths (NFR5).
- No dependencies, plain Node ESM; every function takes its folders as input so tests use temp folders.
### Improvement Opportunities
- `collectStageEvidence` is private and `report`/`export` do not read session file writes: any per-stage figure derived from lines added or modified must reuse `readFileWrites` and `changedFilesInWindows`, and would need that data exposed (details: code-quality-assessment.md).
- `runExport` credits use `now` for open windows while `report` ends them at the audit's last time; hours always use the no-`now` windows.
- Three printers (`formatWithHours`, `reportText`, `combineHours`) each own their hours columns, so a new hours figure touches all three.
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
  participant U as Person
  participant A as actions.mjs runAdjust
  participant P as project.mjs
  participant C as changes.mjs
  participant S as assistant.mjs
  participant F as adjustments file
  U->>A: adjust [--intent n] [--assistant cmd] [--yes]
  A->>P: stageArtifactFiles, readGitHistory, readFileWrites
  A->>C: changedFilesInWindows(writes, windows, root), locateChanges
  A-->>U: preview of what would be sent (no --yes: stop)
  A->>S: buildPrompt(evidence), runAssistant(command, prompt)
  S-->>A: reply text
  A->>A: extractReply, mergeAdjustments
  A->>P: writeAdjustments(file, serializeAdjustments)
  P->>F: temp file, rename
  U->>A: report or export: shows adj manual h and adj saved h
  U->>A: combine a.json b.csv
  A->>A: combineHours (rates x scope and level x exported multiplier)
```
Text fallback: `adjust` gathers the same per-stage evidence as `artifacts` (including `+added -removed` lines per changed file), shows what would be sent, and only with `--yes` sends it to the assistant, checks the reply and rewrites the adjustments file; `report` and `export` then read and apply it, `export` stores the multiplier per stage and `combine` applies it.

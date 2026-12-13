## Architecture Analysis
### System Overview
A small local command-line tool plus a Kiro skill file. Layers: a bin script prints and sets the exit code; `cli.mjs` parses arguments; `actions.mjs` runs the five actions; `project.mjs` reads the project, audit, intents.json, `traceability.json`, the adjustments file, git history, Kiro session files (credits and file writes); `lib.mjs`, `intents.mjs`, `complexity.mjs`, `adjust.mjs`, `cocomo.mjs`, `changes.mjs`, `rates.mjs` (except its file read), `exportfile.mjs`, `html.mjs` and `charts.mjs` hold the logic; `assistant.mjs` splits the assistant command, builds the prompt and starts the program. No server, network or database. Only `export` writes the file the person names, `--html` writes the page the person names, and `adjust --yes` writes the adjustments file. `project.mjs` runs `git log` through `execFileSync`; `assistant.mjs` runs the assistant through `spawnSync` (no shell).
### Architectural Style
Layered functional core with an imperative edge. Evidence: `lib.mjs`, `intents.mjs`, `complexity.mjs`, `adjust.mjs`, `cocomo.mjs`, `changes.mjs`, `exportfile.mjs`, `html.mjs`, `charts.mjs` do no file access (rates are read in `rates.mjs` `loadRates`); `project.mjs` is the reader; `actions.mjs` returns `{stdout, stderr, exitCode}` and never prints or exits (its `writeHtmlFile` and `runExport` write the files the person names); only `bin/aidlc-stage-credits.mjs` prints and ends the process (BR6.3). Everything is synchronous. Rendering is shared through a model: `reportModel` (intents.mjs) builds head/body/footnote/data once and both the text (`formatWithHours`) and the HTML (`reportHtml`) read it; `export` (`reportText`) and `combine` (`combineHours`, `combineHoursText`, `combineHtml`) have their own printers.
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
  Act --> Html[html.mjs]
  Act --> Charts[charts.mjs]
  Asst --> Adj
  Exp --> Lib
  Ints --> Lib
  Ints --> Rates
  Ints --> Adj
  Ints --> Coco[cocomo.mjs]
  Ints --> Chg
  Ints --> Html
  Ints --> Charts
  Rates --> Cx
  Rates --> Coco
  Proj --> Lib
  Proj --> Rates
  Proj --> Adj
  Proj --> Chg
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
  Act -->|--html writes| Page[(report.html)]
```
Text fallback: the skill tells Kiro to run the bin script; it calls `cli.mjs`, which calls `actions.mjs`. Actions use `project.mjs` to read the space, intents, scopes, audit files, the requirement-ID file, the adjustments file, git history and Kiro sessions; `rates.mjs` loads rates (including the `cocomo` settings from `cocomo.mjs`) and resolves manual hours; `complexity.mjs` turns windows and ID count into a level; `lib.mjs` and `intents.mjs` parse, attribute and compute hours, sizes and COCOMO shares; `adjust.mjs` parses and applies multipliers; `changes.mjs` finds what a stage wrote (and its lines) and committed; `assistant.mjs` talks to the assistant for `adjust`; `exportfile.mjs` builds and reads export files; `html.mjs` and `charts.mjs` render the page.
### Data Flow
1. `report` (`runReport`): `findProjectRoot`, `readActiveSpace`, `listIntents`, optional `--intent` filter, `readIntentAudits`, `loadRates` (rates, limits, `cocomo`), `findSessions`, `readCreditRecords`, `attributeIntents`, `levelOfIntent` per intent, `stageSizes(audits, readFileWrites(sessions), root)` (lines added per intent and stage), `computeHours(audits, scopes, rates, levels, {settings, sizes})` (rows `{intent, scope, level, stage, manual, actual, saved, noRate, cocomo}`; COCOMO via `allocateCocomo`, once per intent), then `adjustHours` (`--no-llm-adjust` gives multiplier 1, else `loadAdjustments` then `applyAdjustments`; rows gain `multiplier, clamped, adjManual, adjSaved`), then `hoursHeadline` and `formatIntentsReport(totals, hours)` (`formatWithHours` over `reportModel`: columns credits, manual h, actual h, saved h, adj manual h, cocomo h, adj saved h). With `--html` the same model feeds `reportHtml` and `writeHtmlFile`. Warnings go to stderr.
2. `export` (`collectRun`): the ACTIVE intent only; same hours path; `buildExport` (v5: scope, level, per-stage `elapsed_hours`, `multiplier`, `cocomo_hours`; manual hours are NOT stored) and `serializeExport`; stdout is `reportText` (headline, intent line, credits table, one hours totals line without cocomo).
3. `combine`: `parseExport` per file (v1 to v5), newest export per (person, intent), `combineHours` recomputes manual hours from current rates, scope and level and multiplies by each stage's exported multiplier (1 with `--no-llm-adjust` or for v1 to v3); cocomo is the sum of the exported `cocomo_hours` (v5 only; `n/a` otherwise), never recomputed; prints its own table and `hoursHeadline`; `--html` adds `combineHtml`. `combine` has no session folder and no `--adjust-file`; it sees only what an export file holds.
4. `artifacts` and `adjust`: `collectStageEvidence` (private in actions.mjs; not read in this run) per intent and stage window; unchanged from the earlier scan: `stageArtifactFiles`, `commitsBetween`, `changedFilesInWindows`, `locateChanges`; `runAdjust` adds `buildPrompt`, `runAssistant`, `extractReply`, `mergeAdjustments`, `serializeAdjustments`, `writeAdjustments`.
Adjustment multipliers come from the adjustments JSON file; nothing derives one inside `report`, `export` or `combine`.
### Key Design Decisions
- Kiro's own records are the credit source (not an estimate); hours saved is explicitly an estimate (manual minus actual wall clock).
- Attribution by timestamp, half-open `start <= t < end`; the latest-starting window wins; a re-entered stage is a new window and sums per stage name; a skip closes a window like a completion.
- Session matching by project path only; sessions carry no intent, so intent attribution rests entirely on the audit windows.
- Rates replace, never merge: `--rates-file` over project file over built-ins. The rates file reserves the top-level keys `complexity`, `assistant` and `cocomo`; every other top-level key is a scope. Adjustments file likewise.
- COCOMO is computed once per intent on the total lines of the stages that have lines, then split by line share, so shares add up to the intent figure (B above 1 makes it larger than separate per-stage runs); it is a comparison figure and never feeds saved hours or the headline.
- Bad rates or adjustments files are refused with a message naming file, scope or intent and field (`{error}` returned, `fail()` in actions, exit 1); nothing is skipped silently.
- The tool never judges content itself: the multiplier is an assistant or human judgment kept in a file, clamped 0.25 to 4.0, with `basis` read and dropped (never exported).
- Export carries scope, level, elapsed hours, multiplier and `cocomo_hours` (v5) so `combine` can compute hours without the other person's project. Hours only, no paths or line counts (NFR5).
- The HTML page is one self-contained file (inline CSS, SVG charts, one small script), deterministic (no date), written through a temp file and rename.
- No dependencies, plain Node ESM; every function takes its folders as input so tests use temp folders.
### Improvement Opportunities
- The report text and page explain none of `manual h`, `adj manual h` or `cocomo h`; the explanation lives only in README.md and SKILL.md. A single explanation text, owned by one module, could feed the text report, `export`, `combine` and both HTML pages (details: code-quality-assessment.md).
- `runExport` credits use `now` for open windows while `report` ends them at the audit's last time; hours always use the no-`now` windows.
- Hours columns are owned by `reportModel` (report text and page), `reportText` (export) and `combineHours` (combine text and page), so a new hours figure or note touches all of them.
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
  U->>B: aidlc-stage-credits [report] [--intent n] [--rates-file f] [--adjust-file f] [--no-llm-adjust] [--html f]
  B->>A: runReport(startDir, sessionsRoot, intents, ratesFile, adjustFile, noAdjust, html, force)
  A->>P: findProjectRoot, readActiveSpace, listIntents, readIntentAudits
  A->>R: loadRates(projectDir, ratesFile)
  A->>P: findSessions, readCreditRecords, readFileWrites
  A->>I: attributeIntents(audits, records), stageSizes(audits, writes, root)
  A->>I: computeHours(audits, scopes, rates, levels, cocomo)
  I->>R: resolveHours(rates, scope, stage, level)
  I->>I: allocateCocomo(sizes, settings)
  A->>P: loadAdjustments(projectDir, adjustFile)
  A->>J: applyAdjustments(hours, adjustments, knownIntents)
  A->>I: hoursHeadline, formatIntentsReport(totals, hours), reportHtml(reportModel)
  A-->>B: stdout, stderr (warnings), exitCode (page written to the --html file)
  B-->>U: headline, counts line and table, or error message
```
Text fallback: the person runs the command; the CLI layer calls `runReport`, which reads audits, rates, sessions, file writes, scopes and requirement-ID counts, attributes credits, computes manual, actual and saved hours and the COCOMO shares, loads the adjustments file and applies its multipliers, formats headline and table (and, with `--html`, writes the page) and returns text, warnings and exit code.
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
  A->>A: combineHours (rates x scope and level x exported multiplier, exported cocomo_hours)
```
Text fallback: `adjust` gathers the same per-stage evidence as `artifacts`, shows what would be sent, and only with `--yes` sends it to the assistant, checks the reply and rewrites the adjustments file; `report` and `export` then read and apply it, `export` stores the multiplier and the COCOMO hours per stage and `combine` applies them.

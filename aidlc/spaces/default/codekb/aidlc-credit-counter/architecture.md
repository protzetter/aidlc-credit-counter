## Architecture Analysis

### System Overview
A small local, read-only command-line tool plus a Kiro skill file. Layers: a bin script prints and sets the exit code; `cli.mjs` parses arguments; `actions.mjs` runs the three actions; `project.mjs` reads the project, audit and Kiro files; `lib.mjs`, `intents.mjs` and `exportfile.mjs` hold pure logic. No server, network or database. Only `export` writes a file, the one the person names.

### Architectural Style
Layered functional core with an imperative edge. Evidence: `lib.mjs`, `intents.mjs` and `exportfile.mjs` do no file access; `project.mjs` is the only reader (read-only); `actions.mjs` returns `{stdout, stderr, exitCode}` and never prints or exits; only `bin/aidlc-stage-credits.mjs` prints and ends the process (BR6.3).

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
  Exp --> Lib
  Ints --> Lib
  Proj --> Lib
  Proj -->|reads| Sessions[(~/.kiro/sessions)]
  Proj -->|reads| Audit[(intents/INTENT/audit/*.md)]
  Proj -->|reads| IntentsJson[(intents.json dirName)]
  Proj -->|reads| Active[(active-space, active-intent)]
  Act -->|export only writes| File[(file.json or file.csv)]
  Act -->|combine reads| File
```

Text fallback: the skill tells Kiro to run the bin script; it calls `cli.mjs`, which calls `actions.mjs`. Actions use `project.mjs` to read the space, intents, audit files and Kiro sessions, `lib.mjs` and `intents.mjs` to parse and attribute, and `exportfile.mjs` to build and read export files. `export` writes one file; `combine` reads export files.

### Data Flow
Two separate attribution paths exist:
1. `report` (`runReport`): `findProjectRoot`, `readActiveSpace`, `listIntents` (`intents.json` `dirName`s, else folders), optional `--intent` filter (unknown name stops), `readIntentAudits` (an intent without an audit file is a stderr warning), `findSessions`, `readCreditRecords`, then `attributeIntents(audits, records)` over ALL selected intents' windows together (latest-starting window wins, ties to the later intent; open windows end at that audit's last time, no `now`), and `formatIntentsReport`. No active intent needed.
2. `export` (`collectRun`): the ACTIVE intent only: `readActiveIntent`, `readAudit`, `parseStageWindows(audit, now)`, `attribute`, then `buildExport` and `serializeExport` (JSON or CSV by file ending); stdout is the single-intent `formatReport` table with an `Intent:` header line.
3. `combine`: `parseExport` per file, newest export kept per (person, intent), one section per intent (stage x person rows, outside row, TEAM TOTAL).
`intents.json` `scope` is never read; the export has no scope or hours field.

### Key Design Decisions
- Kiro's own records are the credit source (not an estimate).
- Attribution by timestamp, half-open `start <= t < end`; the latest-starting window wins; a re-entered stage is a new window and its credits are summed per stage name.
- Session matching by project path only; sessions carry no intent, so intent attribution rests entirely on the audit windows.
- The multi-intent report attributes across intents in one pool, so a record counts once; the export keeps format version 1 with one intent per file (compatible with `combine`).
- No dependencies, plain Node ESM; every function takes its folders as input so tests use temp folders.

### Improvement Opportunities
- For the hours feature: one place that resolves rates (project-local file, `--rates-file` override, defaults for `poc`, `refactor`, `express`) and one scope lookup by intent `dirName`, shared by report, export and combine.
- The report and export paths attribute differently (open-window end, cross-intent competition), so credits for the same intent can differ; decide which the estimate uses. Details: code-quality-assessment.md.

## Interaction Diagrams

```mermaid
sequenceDiagram
  participant U as Person or Kiro
  participant B as bin script and cli.mjs
  participant A as actions.mjs
  participant P as project.mjs
  participant I as intents.mjs
  U->>B: aidlc-stage-credits [report] [--intent n]
  B->>A: runReport(startDir, sessionsRoot, intents)
  A->>P: findProjectRoot, readActiveSpace, listIntents
  A->>P: readIntentAudits(selected)
  A->>P: findSessions, readCreditRecords
  A->>I: attributeIntents(audits, records)
  A->>I: formatIntentsReport(totals)
  A-->>B: stdout, stderr (warnings), exitCode
  B-->>U: header line and table, or error message
```

Text fallback: the person runs the command; the CLI layer calls `runReport`, which finds the project and space, lists and filters the intents, reads each audit and the project's sessions, attributes credits across all intents, formats the table and returns the text, any warnings and the exit code for the bin script to print.

```mermaid
sequenceDiagram
  participant U as Person
  participant A as actions.mjs
  participant E as exportfile.mjs
  U->>A: export out.json --person ana
  A->>A: collectRun (active intent, attribute)
  A->>E: buildExport(person, intent, exportedAt, totals)
  A->>E: serializeExport(json or csv)
  A-->>U: report text and file written
  U->>A: combine a.json b.csv
  A->>E: parseExport per file (skip bad files, exit 2)
  A->>A: keep newest per person and intent, group by intent
  A-->>U: one table section per intent, TEAM TOTAL
```

Text fallback: export runs the single-intent run, builds the export object and writes JSON or CSV; combine parses each file, drops unusable ones (including a higher `format_version`) with a warning, keeps the newest export per person and intent, and prints one section per intent.

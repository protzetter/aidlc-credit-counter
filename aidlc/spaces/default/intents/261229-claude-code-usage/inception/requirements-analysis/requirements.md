# Requirements

Sources: the intent statement (`intent-statement.md`, answers noted as Intent Q1 to Q8), this stage's answers (RA Q1 to RA Q8, in `requirements-analysis-questions.md`), and the code knowledge base (`business-overview.md`, `architecture.md`, `code-structure.md`). The project's `PRODUCT.md` is cited where it is the source.

## Intent Analysis

The person runs AI-DLC and wants `aidlc-stage-credits`, which reports Kiro credits per AI-DLC stage and intent today, to report Claude Code usage "the same" way (Intent Q1). The first version reads Claude Code's own session files offline (Intent Q4), shows token counts plus an estimated dollar cost (Intent Q2), puts both tools in one combined report (Intent Q3), keeps the hours-saved estimate unchanged (Intent Q5), and reaches the exports, the team view and the dashboard (Intent Q6). Today Kiro is the only usage source, hard-wired in `bin/aidlc-stage-credits.mjs` and in the "No Kiro data found" stops (`architecture.md`, "Seams for a second usage source"; `business-overview.md`).

## Functional Requirements

### FR1 Read Claude Code usage

- **FR1.1** The tool shall read Claude Code usage from Claude Code's session files on this machine, offline, with no network request. (Intent Q4)
- **FR1.2** A Claude Code session shall belong to the project when its working folder is the project folder or a folder inside it, the same rule as Kiro. (RA Q3)
- **FR1.3** Each usage record shall carry its time, its model and its token counts. The report shall show one total token count per stage (input, output and cache added together). The tool shall keep input, output and cache counts apart internally so each kind can be priced. (RA Q1, RA Q2)
- **FR1.4** A usage record shall be attributed to a stage window by the rule used for Kiro: the window with `start <= time < end`, the latest-starting window wins, and a record in no window goes to `outside any stage`. Kiro and Claude Code usage in the same window both count. (Intent Q3; `architecture.md`, Data Flow 2)
- **FR1.5** A malformed line among valid ones shall be skipped and counted, never stop the run. A last line that is still being written shall be ignored as incomplete. A record repeated in a session file shall be counted once. An empty or unreadable session file shall be skipped with the path named in a warning on standard error. (corner checklist: formats the product parses, files and paths)
- **FR1.6** A record with a missing or unknown token field shall have that field treated as unknown, not zero. Its other fields shall still count, and the stage shall show how many records were affected. (corner checklist: numbers and units)

### FR2 Estimate the dollar cost

- **FR2.1** The tool shall ship a built-in price table for the common Claude models, with a price per token kind. The person shall be able to override or extend it in the rates file. (RA Q2)
- **FR2.2** The dollar estimate of a record shall be its input, output and cache token counts times the price of its model for each kind. (RA Q1, RA Q2)
- **FR2.3** A record whose model has no price shall keep its tokens, show its dollars as "no price", and never be counted as free. The stage and intent totals shall say how many records have no price. (corner checklist: numbers, units and money)
- **FR2.4** Dollar amounts shall be handled as exact decimals in minor units (cents or smaller), never floating point. Shown parts shall add up to the shown total, or the difference shall be labelled. Every dollar figure shall be labelled as an estimate. (corner checklist: numbers, units and money; `PRODUCT.md` product principle "Show the estimate as an estimate")
- **FR2.5** A bad prices entry in the rates file shall be refused with a message naming the file, the model and the field, like the other rates file errors. (`architecture.md`, Key Design Decisions)

### FR3 One combined report

- **FR3.1** `report` shall show Kiro and Claude Code figures in one report, and each stage shall show which tool each figure came from. (Intent Q3)
- **FR3.2** Each intent shall show separate totals per tool: credits for Kiro, tokens and dollars for Claude Code. (RA Q4)
- **FR3.3** The report shall also show one grand total in dollars: Kiro credits times the credit cost, plus the Claude Code dollar estimate. The credit cost shall be the existing `money.credit_cost`. (RA Q4; `business-overview.md`, Money)
- **FR3.4** When only one tool has data for the project, the report shall show what exists and say nothing about the missing tool. (RA Q6)
- **FR3.5** A tool with no data in a stage or intent shall show "n/a" or blank, never 0. (corner checklist: numbers, units and money)
- **FR3.6** The hours-saved estimate (manual, actual, saved, adjusted and COCOMO hours) shall be computed exactly as today. Claude Code usage shall not change any hours figure, except through FR6. (Intent Q5)
- **FR3.7** `report`, `dashboard`, `export` and `calibrate` shall use the same two usage sources. (Intent Q3, Intent Q6)

### FR4 Exports and the team view

- **FR4.1** `export` shall write a new format version (version 6) holding, per stage, a tool field with the token and dollar figures beside the Kiro credits. The reader shall still read versions 1 to 5. A tool that only knows older versions shall refuse version 6 with a clear message. (RA Q5; `architecture.md`, Key Design Decisions)
- **FR4.2** The JSON and the CSV forms of version 6 shall both carry the new figures. The CSV reader shall stay strict about its column layout. (Intent Q6; `architecture.md`, the finding on `parseExport`)
- **FR4.3** `combine` shall read version 6 beside older versions, keep the newest export per person and intent, and show Claude Code tokens and dollars per stage and person with team totals, in the text and in `--html`. (Intent Q6)
- **FR4.4** An export shall hold no paths, file names, line counts, commit hashes, session ids, project names or prompts, as today. This covers the new figures. (`architecture.md`, Key Design Decisions)

### FR5 Dashboard and pages

- **FR5.1** The dashboard shall show, for each intent and each stage, the Kiro credits and the Claude Code tokens and dollars, and the grand total in dollars. (Intent Q6, RA Q4)
- **FR5.2** Labels in the dashboard, the HTML pages and the text output that say "Kiro credits" or "credits" alone shall say what they cover now that two tools are shown. (`architecture.md`, Improvement Opportunities)
- **FR5.3** The block "How the hours are worked out" shall explain the Claude Code figures: where the tokens come from, how the dollar estimate is worked out, which price table is in effect, how to change it, and what "no price" and "n/a" mean. (`business-overview.md`; `PRODUCT.md` product principle on tracing every figure)
- **FR5.4** The dashboard shall stay usable under the accessibility rules in `PRODUCT.md`: WCAG 2.1 AA contrast, full keyboard use, text equivalents for charts, state never shown by colour alone, 360 px to 1920 px wide. (`PRODUCT.md`, Accessibility and Inclusion)

### FR6 COCOMO from Claude Code writes

- **FR6.1** The `COCOMO hours` figure shall count the lines added by Claude Code's file writes and edits in the project during a stage's windows, the same way it counts Kiro writes today. A stage built only with Claude Code shall therefore show a COCOMO figure. (RA Q7)
- **FR6.2** Files under `aidlc/`, `.kiro/` and `.git/` shall stay excluded, and tests and documentation shall count, as for Kiro. (`business-overview.md`, COCOMO)

## Non-Functional Requirements

- **NFR1 Accuracy**: Token counts shall match the Claude Code session records exactly, with no margin. The dollar estimate shall match the same records and price table to the cent. Automated tests shall prove it on fixture session records. (RA Q8)
- **NFR2 Offline and dependency-free**: The command-line tool shall stay plain Node 22 with no dependencies, shall make no network request, and the pages shall stay single self-contained files. (`architecture.md`, Key Design Decisions; `PRODUCT.md`, Capabilities and Constraints)
- **NFR3 Deterministic output**: The same input shall give the same text and the same file, and pages shall hold no date of their own. (`architecture.md`, Key Design Decisions)
- **NFR4 Existing behaviour stays green**: The existing test suite (24 test files plus 2 dashboard tests) shall keep passing, except for the expectations that change on purpose through FR3 and FR5.2. (org rules, Testing Posture for the `refactor` scope; `code-structure.md`)
- **NFR5 Read-only on the person's data**: The tool shall only read Claude Code's files and write only the files the person names, as it does for Kiro. (`business-overview.md`; `architecture.md`, Architectural Style)
- **NFR6 Bounded reading**: A very large or very long session file shall be read in a way that keeps the command responsive, and any cap shall be stated in the output. (corner checklist: collections and lists)

## Constraints

- The first version supports Kiro and Claude Code only. (Intent Q7)
- Time handling stays as today: instants are epoch milliseconds, windows are half-open, and times in pages are shown in UTC. (`code-structure.md`, Patterns)
- The hours table, the rates file layout and the existing `money` entry keep working unchanged for projects that only use Kiro. (`architecture.md`, Key Design Decisions)

## Assumptions

- Claude Code's session files on this machine hold the time, model and token counts needed for FR1.3, and the time allows attribution to stage windows. This is unverified and shall be checked first in Functional Design, with a fallback proposed if it fails. (Intent Q4 and the accepted intent assumption)
- Prices in the built-in table are in US dollars per token kind for each model and change over time, so the person overrides them in the rates file when they are out of date. (RA Q2)
- Claude Code and Kiro sessions can overlap in time. Both are counted, because each is real usage. (FR1.4)
- A project folder reached through a symlink or spelled two ways is treated as one project, using the same project-root rule as Kiro. (corner checklist: files and paths)
- Single-user, local tool: no identity, tenant or personal-data rules apply beyond FR4.4. (corner checklist, deployment shape)

## Out of Scope

- Any usage source other than Kiro and Claude Code. (Intent Q7)
- Fetching prices from the network, since the tool stays offline. (NFR2)
- Changing how hours saved, adjusted hours or COCOMO factors are calculated. (Intent Q5)
- Splitting the token column in the report into input, output and cache. Only the total is shown. (RA Q1)

## Open Questions

- Does the existing Kiro-only output change when the grand total in dollars (FR3.3) is added, for example in the headline of `report`? To decide in Functional Design.
- Which error does the tool show when neither Kiro nor Claude Code has data? It keeps stopping as today unless Functional Design decides otherwise. (FR3.4 covers only the case where one tool has data.)
- How a session that uses several models is priced and shown. Tentatively each record is priced by its own model (FR2.2).
- How the built-in price table is kept current between releases. (FR2.1)

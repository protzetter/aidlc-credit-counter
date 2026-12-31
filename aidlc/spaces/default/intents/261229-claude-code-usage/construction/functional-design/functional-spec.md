# Functional Specification

Behaviour of `aidlc-stage-credits` once Claude Code is a second usage source. It extends the flows in `architecture.md` and `api-documentation.md` of the code knowledge base ("Seams for a second usage source") and covers requirements `FR1` to `FR6` and `NFR1`, `NFR3`, `NFR6` of `requirements.md`. There are no Units, no domain design and no contract design in this plan, so the existing code structure is the design baseline: one package, the layers in `code-structure.md`, one unit of work.

## Design decisions

| Decision | Choice | Why |
|----------|--------|-----|
| Where Claude Code is read | One new reader next to the Kiro reader in the data-access layer; the bin script names the Claude Code root and passes it down, like the Kiro root | Keeps the pure layers free of file access (`architecture.md`, Architectural Style) |
| Shape of a usage record | A record carries its source; Kiro records keep `credits`, Claude Code records carry tokens by kind and a model | The attribution code only needs a time and a source (BR1.4) |
| Dollars | Exact whole nano-dollars; one rounding to cents when shown | NFR1 asks for a match to the cent |
| Prices | Built-in table plus a reserved `prices` key in the rates file, merged per model prefix | A person can fix one stale price without losing the others (BR2.1) |
| Collection | One shared collection step for `report`, `dashboard`, `export` and `calibrate` | Today each has its own path and its own "No Kiro data" stop (BR3.7) |
| Export | Version 6 with a Claude Code block and per-model figures in JSON | Version 5 holds one `credits` number and drops unknown fields (BR4.1) |
| Session cost record | Claude Code's own session cost record is not used for any figure | It has no per-stage time; use it only as a cross-check in tests if the fixtures include it |

## Workflows

### WF1 Collect usage (all actions that read usage)

1. The bin script names the Kiro root and the Claude Code root and passes both to the command. `cli.main` hands them to the action. (BR1.1)
2. The shared collection step reads the Kiro sessions as today.
3. For Claude Code, it lists the subfolders of the Claude Code root whose names start with the project root written the way Claude Code names folders. For each session file there, it reads lines in a stream. (BR1.2, BR7.1)
4. For each line: skip invalid JSON and count it; ignore an unfinished last line; keep assistant records with a usage block; take time, model, session id, message id and the token kinds; drop a record already seen with the same session id and message id. (BR1.3, BR1.5)
5. Confirm each kept session by the working folder in its records: equal to the project root or inside it. Otherwise drop the session. (BR1.2)
6. A token kind that is missing or not a whole number stays unknown and counts the record as incomplete. (BR1.6)
7. Read tool calls that write or edit project files, when the files carry them, into file writes. (BR6.1)
8. If neither tool has a record: stop with the message of BR3.8, exit code 1, no file written.
9. Otherwise return, per tool, records and file writes, plus the number of skipped files and lines. One warning on standard error says how many were skipped. (BR1.5)

### WF2 Attribute and price

1. For each tool, attribute records to stage windows with the existing rule: `start <= t < end`, latest-starting window wins, otherwise `outside any stage`. (BR1.4)
2. For each Claude Code record, find the price by the longest matching model prefix, compute nano-dollars per kind, and add them. A record with no matching prefix adds tokens only and one to `unpriced_records`. (BR2.2, BR2.3)
3. Per stage and tool, build a `StageUsage` with totals, the list of `ModelUsage`, and the counts of unpriced and incomplete records. A tool with no record in a stage has no `StageUsage`: its figure is n/a. (BR3.5)
4. COCOMO sizing counts file writes of both tools by the existing window rule and excluded folders. A stage with no counted lines shows `n/a`. (BR6.1)
5. Hours are computed exactly as today and never read usage. (BR3.6)

### WF3 Build the report

1. Decide the columns: Kiro columns if any Kiro record belongs to the project, Claude Code columns if any Claude Code record does, and the total dollars column always. (BR3.1, BR3.4)
2. For each stage row show each present tool's figure or `n/a`, and the row's total dollars: Kiro credits times the credit cost plus Claude Code dollars. (BR3.3)
3. Each intent subtotal and the TOTAL show each tool's totals and the grand total. Subtotals plus `outside any stage` add up to the TOTAL. (BR3.2)
4. A figure whose scope has unpriced records carries the label `partial` and the count. (BR3.9)
5. After the hours headline, add one line with the estimated cost and its two parts. All dollar figures say estimate; rounding that breaks an addition is said. (BR2.4, BR3.3)
6. End with the explanation block, now with the part on Claude Code figures when Claude Code data exists. (BR5.3)
7. `--html` renders the same model: summary table, charts per intent for credits, tokens and dollars, per-stage figures in the fold-away sections.

Illustrative layout of one intent (not final wording):

```
intent: claude-code-usage
  stage            Kiro credits   Claude Code tokens   Claude Code dollars (est.)   total dollars (est.)
  intent-capture   12.40          310,500              2.14                         2.39
  subtotal         12.40          310,500              2.14 (2 records without price)   2.39 partial
```

### WF4 Export and combine

1. `export` builds per-stage rows with version 6 fields, one `credit_cost` and the price table as-of date at the top, and writes JSON (with per-model figures) or CSV (without). (BR4.1, BR4.2)
2. The reader accepts versions 1 to 6. An older tool refuses version 6 and names the version.
3. `combine` keeps the newest export per person and intent, sums exported tokens and dollars, uses each export's own credit cost for its Kiro credits, and marks partial when any export has unpriced records. An older export shows n/a for Claude Code. (BR4.3)
4. `combine --html` carries the same figures.

### WF5 Dashboard

1. `runDashboard` uses the same collection and attribution as `report` and adds the new figures and the model lists to each intent's data. (BR5.1)
2. The card shows credits, tokens, dollars and the grand total; the detail view shows the stage table and each Claude Code stage's models. See `frontend-components.md`.
3. The explanation block is the same as in `report`. (BR5.3)

### WF6 Rates file

1. `loadRates` reads the reserved `prices` key beside `cocomo`, `money`, `complexity` and `assistant`. (BR2.1)
2. A bad entry is refused with a message naming the file, the model prefix and the field. A file with only reserved keys keeps the built-in hours.

## State machines

The tool holds no lifecycle entities. The one state that matters is the pricing state of a record, which decides how it is shown.

| Current state | Event | Guard | Next state | Shown as |
|---------------|-------|-------|------------|----------|
| Read | Model matches a price prefix, all kinds known | none | Priced | dollars |
| Read | Model matches a price prefix, a kind unknown | none | Priced, incomplete | dollars from known kinds, counted as incomplete |
| Read | No price prefix matches, or no model | none | Unpriced | tokens only; counted; totals labelled partial |
| Priced, Priced incomplete, Unpriced | Added to a stage total | none | Counted | terminal for the run |

## Error catalog

| Condition | Behaviour | Rule |
|-----------|-----------|------|
| No usage from either tool | One message naming both folders on standard error, exit code 1, no file | BR3.8 |
| Bad line or unreadable file | Skip; one warning with the counts and the first unreadable path | BR1.5 |
| Missing or non-numeric token count | Kind unknown; record counted as incomplete | BR1.6 |
| Model without a price | Tokens kept; dollars absent; total labelled partial | BR2.3, BR3.9 |
| Bad `prices` entry in the rates file | Refuse the file naming file, model prefix and field | BR2.1 |
| Export version newer than the tool | Refuse with the version named | BR4.1 |
| CSV with an unexpected column set | Refuse naming the file and expected columns | BR4.2 |
| Export file that cannot be read in `combine` | Skip with a warning, exit code 2 at the end as today | BR4.3 |

## Rules summary (derived from rules.md)

| Rule | Statement |
|------|-----------|
| BR1.x | Read Claude Code sessions offline for this project's folder; one record per assistant message with usage; skip bad lines; unknown token kinds stay unknown |
| BR2.x | Built-in prices overridable per prefix; exact nano-dollar arithmetic; unpriced records counted, never free |
| BR3.x | Columns per tool present; totals per tool plus a grand total in dollars; n/a not 0; partial label; no usage from either tool stops the run |
| BR4.x | Export version 6; strict CSV; combine sums exported figures |
| BR5.x | Dashboard and labels name the tool; explanation block covers Claude Code |
| BR6.1 | COCOMO lines from Claude Code writes when recorded, otherwise n/a |
| BR7.1 | Stream the files; 100 MB in 10 seconds |

## Assumptions to verify at the start of Code Generation

- The edit and write tool calls of Claude Code carry the written text and use the names Write, Edit and MultiEdit. The sessions checked held no such calls, so no fixture of them exists yet. If the assumption fails, BR6.1 gives n/a and nothing else changes.
- The Claude Code folder name is the project path with every character that is not a letter or digit replaced by a dash. This holds for the folder name seen on this machine; the session working folder check (BR1.2) protects against a wrong guess.
- Claude Code may repeat a message id in a session file when it streams. No repeat was seen in the sessions checked; BR1.5 handles it either way.
- The tool honours the Claude Code configuration folder environment variable if the person sets one. Not checked; the bin script names the default root only until the person says otherwise.
- The built-in price table needs a published price list as its source. Code Generation records the source and its date in the table and the explanation block.

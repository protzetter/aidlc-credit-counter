# Business Rules

Rules for reading Claude Code usage, pricing it, showing it with the Kiro credits, exporting it and counting its file writes. Sources are the requirement IDs in `requirements.md` and the answers in `functional-design-questions.md` (FD Q1 to FD Q7).

## Source of truth

```yaml
rules:
  - id: BR1.1
    statement: The tool reads Claude Code usage only from Claude Code's session folder on this machine, offline, and only reads it.
    category: constraint
    applies_to: [UsageSource]
    trigger: any action that reads usage
    logic: "IF the action reads usage THEN it reads files under the Claude Code root folder (the bin script names it, the way it names the Kiro folder, and passes it down) AND makes no network request AND writes nothing there"
    violation: not applicable; the reader has no write or network path
    source: [FR1.1, NFR2, NFR5]

  - id: BR1.2
    statement: A Claude Code session belongs to the project when its recorded working folder is the project folder or a folder inside it.
    category: validation
    applies_to: [UsageRecord]
    trigger: choosing which session files to read
    logic: "IF a subfolder of the Claude Code root has a name that starts with the project root written the way Claude Code names its folders THEN its session files are candidates, AND a session counts only when its records carry a working folder that equals the project root or lies inside it; a session whose records give no working folder is skipped"
    violation: a session outside the project is left out without a message
    source: [FR1.2, RA Q3]

  - id: BR1.3
    statement: A Claude Code usage record is an assistant record that carries token usage; it yields a time, a model, a session id, a record id and token counts by kind.
    category: calculation
    applies_to: [UsageRecord, TokenCounts]
    trigger: reading one line of a session file
    logic: "IF the line is a record of the assistant kind with a usage block THEN time = its timestamp as epoch milliseconds, model = its model, record id = its message id, input, output, cache read and cache creation counts become the token kinds, with cache creation by lifetime (5 minutes, 1 hour) when given and the single cache creation total stored as 5 minutes otherwise; total tokens = the sum of the known kinds. Records of other kinds (user, attachment, cost-state and the rest) carry no usage and are ignored. Records from subagents (the sidechain flag) count like any other"
    violation: a line that is not such a record is ignored
    source: [FR1.3, RA Q1]

  - id: BR1.4
    statement: Claude Code records are attributed to stage windows by the rule used for Kiro, and both tools count in the same window.
    category: calculation
    applies_to: [StageUsage]
    trigger: building the per-stage figures
    logic: "IF a record's time t satisfies start <= t < end of a window THEN it belongs to that window; when windows overlap the latest-starting window wins; a record in no window goes to outside any stage; Kiro and Claude Code records are attributed independently, so usage of both tools in one window adds to that window under each tool"
    violation: not applicable
    source: [FR1.4]

  - id: BR1.5
    statement: A bad line or file never stops a run, and a repeated record counts once.
    category: validation
    applies_to: [UsageRecord]
    trigger: reading a session file
    logic: "IF a line is not valid JSON THEN skip it and count it; IF it is the last line of the file and has no line end THEN treat it as still being written and ignore it without counting it as bad; IF two lines carry the same session id and message id THEN count the first only; IF a file is empty or cannot be read THEN skip it; the run then prints one warning on standard error that names the number of skipped files and lines, never their content, and names the first unreadable file path"
    violation: the warning is the only trace; the run goes on
    source: [FR1.5, NFR6]

  - id: BR1.6
    statement: A token kind that a record does not give is unknown, not zero, and the stage says how many records are affected.
    category: validation
    applies_to: [TokenCounts, StageUsage]
    trigger: a usage record with a missing or non-numeric count
    logic: "IF a count is missing or not a non-negative whole number THEN that kind is unknown for the record, the other kinds still count, the record is added to the stage's incomplete records, and its dollars are priced from the known kinds only and counted as incomplete"
    violation: the stage shows the incomplete count beside its figures
    source: [FR1.6]

  - id: BR2.1
    statement: Prices come from a built-in table that the rates file can override per model prefix, and a bad prices entry is refused.
    category: policy
    applies_to: [ModelPrice]
    trigger: loading the rates
    logic: "IF the rates file has a prices entry (a reserved key, like cocomo and money) THEN each model prefix in it replaces the built-in entry with the same prefix and the other built-in entries stay; each entry gives a number of zero or more, with at most 6 decimals, for input, output, cache_write_5m, cache_write_1h and cache_read, in US dollars per million tokens; a built-in table carries one as-of date; a file with only reserved keys keeps the built-in hours"
    violation: refuse the file with a message that names the file, the model prefix and the field, like every other rates error
    source: [FR2.1, FR2.5, RA Q2]

  - id: BR2.2
    statement: The dollar estimate of a record is each known token kind times the price of its model for that kind.
    category: calculation
    applies_to: [UsageRecord, ModelPrice]
    trigger: pricing a record
    logic: "dollars(record) = sum over known kinds of (tokens of the kind x price per million tokens of the kind / 1,000,000), worked in whole nano-dollars; a stage's dollars = the sum of its records' dollars; nothing is rounded until a figure is shown"
    violation: not applicable
    source: [FR2.2, FR2.4, RA Q1, RA Q2]

  - id: BR2.3
    statement: A model with no price keeps its tokens, shows no dollars, and is counted.
    category: validation
    applies_to: [ModelUsage, StageUsage]
    trigger: pricing a record whose model matches no prefix
    logic: "the price is the entry with the longest model prefix that the record's model starts with; IF there is none, or the record has no model, THEN the record's dollars are absent, it adds to unpriced_records, and its tokens still add to the totals; the dollar figure of a stage with unpriced records is shown with the count beside it; it is never counted as free"
    violation: not applicable
    source: [FR2.3]

  - id: BR2.4
    statement: Money is exact and shown as an estimate.
    category: calculation
    applies_to: [StageUsage, IntentCost]
    trigger: showing any dollar figure
    logic: "all sums are whole nano-dollars; a figure is rounded half up to cents once, when shown; where shown parts do not add to a shown total because of that rounding, the output says the figures are rounded; every dollar figure carries the word estimate or est. in its heading or caption"
    violation: not applicable
    source: [FR2.4]

  - id: BR3.1
    statement: Each tool's figures sit in columns named for the tool, and a tool that has no data in the run has no column.
    category: policy
    applies_to: [StageUsage]
    trigger: building the report model
    logic: "Kiro columns (credits) appear when at least one Kiro record belongs to the project; Claude Code columns (tokens, dollars est.) appear when at least one Claude Code record belongs to the project; each stage row shows each present tool's figure or n/a; the total dollars column always appears"
    violation: not applicable
    source: [FR3.1, FR3.4, FD Q2]

  - id: BR3.2
    statement: Each intent subtotal and the TOTAL show each tool's own totals.
    category: calculation
    applies_to: [IntentCost]
    trigger: building subtotals and TOTAL
    logic: "per intent: Kiro credits = sum of its stages and its share of outside any stage, Claude Code tokens and dollars likewise; the TOTAL row sums the intents; the subtotals plus outside any stage add up to the TOTAL, as today"
    violation: not applicable
    source: [FR3.2, RA Q4]

  - id: BR3.3
    statement: The grand total in dollars is Kiro credits times the credit cost plus the Claude Code dollar estimate, and every project shows it.
    category: calculation
    applies_to: [IntentCost]
    trigger: building subtotals, TOTAL and the headline
    logic: "grand_total_dollars = kiro_credits x credit_cost + claude_dollars, with credit_cost = money.credit_cost of the rates in effect or 0.02 US dollars; a tool with no data adds nothing; a line under the hours headline gives the estimated cost with its two parts"
    violation: not applicable
    source: [FR3.3, RA Q4, FD Q2]

  - id: BR3.4
    statement: Where a tool has no data the report is silent about it.
    category: policy
    applies_to: [StageUsage]
    trigger: building any output
    logic: "IF only one tool has data THEN no column, line, warning or note names the other tool; the explanation block still says how Claude Code figures are worked out only when Claude Code data exists in the run"
    violation: not applicable
    source: [FR3.4, RA Q6]

  - id: BR3.5
    statement: A missing figure is n/a, never 0.
    category: validation
    applies_to: [StageUsage]
    trigger: showing a figure for a tool and a stage
    logic: "IF the tool has no record in the stage THEN show n/a in text and pages and null in data; a 0 is shown only when records exist and sum to 0"
    violation: not applicable
    source: [FR3.5]

  - id: BR3.6
    statement: Usage figures never change an hours figure.
    category: constraint
    applies_to: [StageUsage]
    trigger: computing manual, actual, saved, adjusted and COCOMO hours
    logic: "manual hours come from the rates, actual hours from the stage windows, adjusted hours from the adjustments; none reads tokens, dollars or credits; COCOMO hours change only through BR6.1"
    violation: not applicable
    source: [FR3.6, Intent Q5]

  - id: BR3.7
    statement: report, dashboard, export and calibrate read both sources through one shared collection step.
    category: policy
    applies_to: [UsageSource]
    trigger: starting any of the four actions
    logic: "the shared step takes the Kiro root and the Claude Code root, reads each that exists, and returns per tool its records and file writes; no action reads usage on its own; combine reads export files only"
    violation: not applicable
    source: [FR3.7]

  - id: BR3.8
    statement: With no usage from either tool the action stops and names both places it looked.
    category: validation
    applies_to: [UsageSource]
    trigger: the shared collection step finds no record from either tool for the project
    logic: "IF neither tool has a session for the project THEN print one message on standard error naming the Kiro sessions folder and the Claude Code sessions folder, write no file and exit with code 1"
    violation: this is the refusal
    source: [FR3.4, FD Q3]

  - id: BR3.9
    statement: A grand total that leaves records out of its dollars says so.
    category: validation
    applies_to: [IntentCost]
    trigger: showing a grand total or a Claude Code dollar figure
    logic: "IF unpriced_records is more than zero for the figure's scope THEN the figure is labelled partial and shows the number of records without a price; the label travels into exports and the dashboard"
    violation: not applicable
    source: [FR2.3, FR3.3, FD Q5]

  - id: BR4.1
    statement: Export format version 6 carries the new figures and nothing that identifies a person, a file or a prompt.
    category: constraint
    applies_to: [ExportRow]
    trigger: export
    logic: "version 6 adds, per stage row, the Claude Code tokens, dollars, unpriced record count and, in the JSON form, the per-model figures, and keeps credits; it adds the credit cost and the price table's as-of date once at the top; it holds no paths, file names, line counts, commit hashes, session ids, project names or prompts; a reader accepts versions 1 to 6; a reader of an older version refuses version 6 with a message that names the version"
    violation: refuse an export that would hold a forbidden field
    source: [FR4.1, FR4.4, RA Q5, FD Q4]

  - id: BR4.2
    statement: The CSV form of version 6 has fixed columns and the reader stays strict.
    category: validation
    applies_to: [ExportRow]
    trigger: export or combine reading a CSV
    logic: "the version 6 CSV has the version 5 columns followed by claude_tokens, claude_dollars and claude_unpriced_records; the reader accepts exactly the column set of a known version; the per-model figures are not in the CSV"
    violation: refuse the file with a message naming the file and the expected columns
    source: [FR4.2]

  - id: BR4.3
    statement: combine adds the Claude Code figures per person and stage and totals them for the team.
    category: calculation
    applies_to: [ExportRow]
    trigger: combine
    logic: "keep the newest export per person and intent; read version 6 beside older versions (an older export has no Claude Code figures and shows n/a); sum tokens and dollars as exported, never recompute prices; the team total in dollars uses each export's own credit cost for its Kiro credits; mark partial when any export has unpriced records; --html carries the same figures"
    violation: a file that cannot be read is skipped with a warning, as today
    source: [FR4.3, RA Q5]

  - id: BR5.1
    statement: The dashboard shows both tools per intent and per stage, with a per-model breakdown in the detail view.
    category: policy
    applies_to: [StageUsage, ModelUsage]
    trigger: building the dashboard data
    logic: "the data per intent carries credits, tokens, dollars, unpriced count and the grand total; per stage the same plus the list of models; the card shows the totals, the detail view shows the stage table and, under each Claude Code stage, its models; the dashboard keeps the accessibility rules of the product (contrast, keyboard use, text for charts, no state by colour alone)"
    violation: not applicable
    source: [FR5.1, FR5.4, FD Q4]

  - id: BR5.2
    statement: Labels say which tool a figure belongs to.
    category: policy
    applies_to: [StageUsage]
    trigger: any heading, caption or label for a usage figure
    logic: "replace a bare credits or Kiro credits label that covers more than Kiro with the tool's name, and name total dollars as the sum of both; the Kiro-only wording stays where only Kiro is meant"
    violation: not applicable
    source: [FR5.2]

  - id: BR5.3
    statement: The block How the hours are worked out explains the Claude Code figures when Claude Code data exists.
    category: policy
    applies_to: [PriceTableState]
    trigger: building the explanation block
    logic: "add a part that says where the tokens come from, how a record is priced, which price table is in effect (built-in, rates file or both) with its as-of date, how to change it, what no price, partial and n/a mean, and the credit cost used for the grand total; it is added after the existing parts and the existing five parts keep their order"
    violation: not applicable
    source: [FR5.3]

  - id: BR6.1
    statement: COCOMO lines count the lines added by Claude Code's file writes when the session records them, and are n/a otherwise.
    category: calculation
    applies_to: [FileWrite]
    trigger: sizing a stage for COCOMO
    logic: "IF the session files record a tool call that writes or edits a project file together with the text written (assumed names: Write, Edit and MultiEdit) THEN lines added = the lines of the new text, and the windows, the excluded folders (aidlc, .kiro, .git) and gross or net counting work as for Kiro; IF they do not THEN a stage has no Claude Code lines and COCOMO shows n/a for it; the session total lines (a field of the cost state record) is never attributed to a stage"
    violation: not applicable
    source: [FR6.1, FR6.2, RA Q7, FD Q7]

  - id: BR7.1
    statement: Session files are read as a stream, within a stated time on a large folder.
    category: constraint
    applies_to: [UsageSource]
    trigger: reading session files
    logic: "each file is read line by line without holding it whole in memory; a folder of 100 MB is read in 10 seconds or less on a normal laptop; the output says how many files and lines were skipped (BR1.5)"
    violation: a test with a generated 100 MB folder fails above the target
    source: [NFR6, FD Q6]
```

## Rules summary

| Rule | Topic | Source |
|------|-------|--------|
| BR1.1 to BR1.6 | Finding, reading and cleaning Claude Code records | FR1.1 to FR1.6 |
| BR2.1 to BR2.4 | Prices and exact dollar arithmetic | FR2.1 to FR2.5 |
| BR3.1 to BR3.9 | One combined report, totals, empty and partial cases | FR3.1 to FR3.7 |
| BR4.1 to BR4.3 | Export version 6 and combine | FR4.1 to FR4.4 |
| BR5.1 to BR5.3 | Dashboard, labels, explanation block | FR5.1 to FR5.4 |
| BR6.1 | COCOMO lines from Claude Code writes | FR6.1, FR6.2 |
| BR7.1 | Reading speed | NFR6 |

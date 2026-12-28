# Requirements Analysis Questions

Your request: "review the "How the hours are worked out" block: use the word "hours" instead of "h" everywhere, display the current rate table and how to change it, and make it clearer and more explicit"

Today the block (end of `report` and `combine` text, the `--html` pages and the dashboard) defines the hour columns (`manual h`, `actual h`, `saved h`, `adj manual h`, `adj saved h`, `cocomo h`), shows the settings in effect (where the hours table comes from, complexity limits, COCOMO settings, adjustments) and lists the inputs per intent. It does not show the rate table itself. The built-in table has 33 stages in 4 scopes (express, poc, refactor, default), and each scope has small, medium and large hours.

## Q1. [Product owner] How much of the rate table should the block show?

Why it matters: the full built-in table is about 130 stage rows per scope and level set, which would bury the explanation. Each intent uses the table of its own scope and complexity level.

A. Only the rows in use: for each scope that an intent in the report uses, its stages with the hours for small, medium and large (the level each intent actually has is marked); stages with 0 hours are listed in one line
B. The complete table of every scope, with all stages and all three levels
C. Only a short summary (the scopes in use, the hours of the 5 biggest stages, and where the full table is), with the full table behind a "show the full table" fold on the page and the dashboard
X. Other (please specify)

[Answer]: A

## Q2. [Product owner] How should "how to change it" be explained?

Why it matters: the project file `aidlc/stage-credits-rates.json` replaces the built-in table completely (nothing is merged), which surprises people, so the steps must say so.

A. Plain steps in the block: the file name and where it goes, a short JSON example, the three rules (replaces everything, missing stage falls back to the scope's default hours, numbers of zero or more), the `--rates-file <path>` option, and how to see the effect
B. Option A, plus a new command `aidlc-stage-credits rates` that prints the current table as ready-to-edit JSON (and writes it to `aidlc/stage-credits-rates.json` only with `--yes`), so a person starts from the real numbers instead of typing them
X. Other (please specify)

[Answer]: A

## Q3. [Product owner] How explicit should the explanation of each figure be?

Why it matters: "explicit" can mean a definition, a formula, or a worked example with real numbers.

A. Each figure gets its definition, its formula in words, and a worked example taken from the first intent in the report (for example "code-generation: manual 89.6 hours, actual 2.0 hours, so saved 87.6 hours")
B. Definition and formula only, no worked example
X. Other (please specify)

[Answer]: A

## Q4. [Developer] Which names stay as they are?

Why it matters: "use hours instead of h everywhere" would also touch names that other programs read. Changing them would break exports from earlier versions and `combine`.

A. Change every visible text (column headings, headline, charts, dashboard, READMEs, SKILL.md, the user manual) to "hours". Keep the export file field names (`elapsed_hours`, `cocomo_hours`), the JSON keys of the rates and adjustments files and the command-line options unchanged
B. Also rename the visible names inside export files, which would need a new export format version
X. Other (please specify)

[Answer]: B

## Q5. [Developer] Follow-up to Q4: which export names should change?

You chose to rename the visible names inside export files. The export files never use the abbreviation "h": their fields are already `credits`, `elapsed_hours` and `cocomo_hours` (JSON), and the CSV columns are `format_version, tool_version, person, intent, scope, complexity, exported_at, kind, stage, credits, elapsed_hours, multiplier, cocomo_hours`. So there is nothing to change for the sake of "hours instead of h". The only open question is whether you want the export names to match the report's new wording (the report calls `elapsed_hours` "actual hours").

A. Keep export format 5 exactly as it is: its names already spell "hours", so nothing is renamed and files from earlier versions and from teammates stay readable and combinable
B. A new export format 6 that renames `elapsed_hours` to `actual_hours` (to match the report), keeps `cocomo_hours`, and still reads format 1 to 5 files; `combine` of older and newer files keeps working
X. Other (please specify)

[Answer]: A

# Requirements Analysis Questions

## Q1. [Product] Which token counts should each Claude Code figure show?

You chose "token counts plus an estimated dollar cost" for Claude Code. Claude Code usage normally separates new input, output, and cached input, and they are priced differently, so the report needs a decision on how much detail to show.

- A. One total token count per stage (input, output and cache added together), plus the dollar estimate
- B. Separate counts for input, output and cache, plus the dollar estimate
- C. Input and output only (cache folded into input), plus the dollar estimate
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Product] Where should the per-token prices come from?

The dollar estimate needs a price per token for each Claude model. Today the only price in the tool is the Kiro credit cost (`money.credit_cost`, default 0.02 US dollars), which you can change in the rates file.

- A. A built-in price table for the common Claude models, which you can override in the rates file
- B. No built-in prices: you give the prices in the rates file, and a model without a price shows its tokens with "no price"
- C. One flat price per million tokens for all models, set in the rates file
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q3. [Product] Which Claude Code sessions belong to this project?

For Kiro, a session counts when its recorded working folder contains the project root. Claude Code keeps its sessions per working folder too, but the exact rule is not yet known.

- A. The same rule as Kiro: sessions whose working folder is the project folder or a folder inside it
- B. Only sessions whose working folder is exactly the project folder
- C. The same as A, and also sessions started in a git worktree of this project
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q4. [Product] How should totals and the headline work when two tools are mixed?

Kiro credits and Claude Code tokens cannot be added together. A combined report still needs one headline and one total row per intent, so this decides what they show.

- A. Separate totals per tool (credits for Kiro, tokens and dollars for Claude Code), with no grand total
- B. Separate totals per tool, plus one grand total in dollars (Kiro credits times the credit cost, plus the Claude Code dollar estimate)
- C. Keep the headline as it is today (Kiro credits and hours saved) and show Claude Code totals beside it
- D. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q5. [Product] How should the export file carry the new figures?

Exports (format version 5) hold one `credits` number per stage. A new figure needs a new format version. `combine` reads exports from teammates who may still use an older version of the tool.

- A. A new version (6) with a tool field and the token and dollar figures; version 6 readers still read versions 1 to 5, and an older tool refuses version 6 with a clear message
- B. Keep version 5 unchanged and write Claude Code figures to a separate export file
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q6. [Product] What should happen when only one of the two tools has data?

Today `report`, `dashboard`, `export` and `calibrate` stop with "No Kiro data found" when the Kiro folder or a matching session is missing.

- A. Report whatever exists; stop with an error only when neither tool has data for the project, and warn on standard error about the one that is missing
- B. Report whatever exists and stay silent about a missing tool
- C. Keep stopping unless Kiro data exists, and treat Claude Code as an optional addition
- D. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q7. [Product] Should the COCOMO estimate count lines written through Claude Code?

`COCOMO hours` is worked out from the lines Kiro wrote into project files during each stage. Claude Code also writes files, so a stage built with Claude Code would show no COCOMO figure unless its writes are counted.

- A. Yes, count lines from Claude Code's file writes and edits as well
- B. No, `COCOMO hours` stays Kiro-only in this version, and Claude Code stages show "n/a"
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q8. [Quality] How exact must the Claude Code figures be?

You said the figures should match what Claude Code itself reports. The requirements need a number to test against. The current Kiro test uses anonymized real records and an expected-results file confirmed by hand.

- A. Token counts must match the session records exactly (no margin); the dollar estimate must match the same records and price table to the cent
- B. Token counts within 1 percent of what Claude Code reports for the same sessions; dollar estimate within 5 percent
- C. Same method as the Kiro test: anonymized real session records plus an expected-results file confirmed by hand, with exact token counts
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

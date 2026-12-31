# Functional Design Questions

## Q1. [Developer] May I look at how Claude Code stores its sessions on this machine?

The requirements assume Claude Code's session files hold the time, model, token counts and file edits the tool needs (FR1.3, FR6.1), but nobody has checked. Claude Code keeps its sessions under your home folder, outside this project, so I will only read them if you allow it.

- A. Yes, read only the folder layout and the field names (no message text) of the sessions for this project, to design the reader
- B. Yes, and read a few full records so the design and the test fixtures match real data (I will keep message text and prompts out of anything I write)
- C. No, I will describe or paste a sample myself, and the design stays on assumptions until then
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Product] Should a Kiro-only project show the new dollar grand total?

The grand total in dollars (Kiro credits times the credit cost, plus Claude Code dollars) is new in `report`, `export` and `combine`. Today these show no dollar figure at all, and a project that only uses Kiro would see its output change.

- A. Always show it, so every project gets the same report layout
- B. Show it only when the project has Claude Code usage, so Kiro-only output stays exactly as today
- C. Show it only when the project's rates file sets a `money.credit_cost`
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q3. [Product] What should the tool do when neither tool has data?

Today it stops with "No Kiro data found". With two sources, the message and the exit code need a decision.

- A. Stop with an error that names both places it looked (the Kiro sessions folder and the Claude Code sessions folder), exit code 1 as today
- B. Print an empty report saying no usage was found, exit code 0
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q4. [Product] How should a stage with several Claude models be shown?

A stage can use more than one model, each priced differently. The requirements price each record by its own model (FR2.2). This decides how much of that the person sees.

- A. One total tokens figure and one dollar figure per stage, with no model detail
- B. The same totals in the report, plus a per-model breakdown in the dashboard's detail view and in `export`
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q5. [Product] How should the dollar grand total behave when some records have no price?

A model that is not in the price table has tokens but no dollars (FR2.3). A grand total that quietly leaves those records out would look complete.

- A. Show the total, labelled "partial", with the count of records that have no price
- B. Do not show a grand total for that intent at all, and say why
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q6. [Quality] How large a Claude Code session folder must the tool handle, and how fast?

The requirements say the tool must stay responsive on very large sessions (NFR6) without a number. This sets the test target.

- A. A folder of 100 MB read in 10 seconds or less on a normal laptop
- B. A folder of 1 GB read in 60 seconds or less on a normal laptop
- C. No time target, but the tool must never read a whole file into memory at once, and must say if it skipped anything
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q7. [Product] What should COCOMO do if Claude Code's session files do not record the lines of an edit?

FR6.1 counts lines written by Claude Code. If the files only say which file was edited, the lines cannot be counted exactly.

- A. Show "n/a" for those stages, as for a stage with no counted lines today
- B. Estimate the lines from the size of the edit text that is recorded, and mark the figure as estimated
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

# Intent Capture Questions

## Sources

- [desc] Initial description: "compose i would like to do the same for claude-code"
- [scope] Workflow-selected scope: `refactor`.

## Q1. [Product] What does "the same for claude-code" mean?

Your request says "the same", but the tool today (`aidlc-stage-credits`) reads Kiro session files and reports Kiro credits per AI-DLC stage and intent, so the answer decides what gets built.

- A. Report Claude Code usage per AI-DLC stage and intent, the way Kiro credits are reported today
- B. Only make the tool and its documentation usable in a project that runs AI-DLC with Claude Code (no new usage numbers)
- C. Both: Claude Code usage numbers and the documentation changes
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Product] What should be counted for Claude Code?

Claude Code has no "credits" the way Kiro does, so the unit shown in the report needs a decision.

- A. Cost in US dollars, estimated from token counts and a price table
- B. Token counts (input, output, cache), with no money figure
- C. Both token counts and an estimated dollar cost
- D. Not yet defined
- X. Other (please specify)

[Answer]: C

## Q3. [Product] How should Claude Code and Kiro figures appear together?

Some intents may have stages run in Kiro and others in Claude Code. This decides whether one report can mix both.

- A. One combined report, with each stage showing which tool it came from
- B. Separate reports: you choose the tool each time you run the command
- C. Claude Code replaces Kiro in the report
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q4. [Developer] Where should the Claude Code data come from?

The tool runs offline and only reads files (`PRODUCT.md`). Where Claude Code keeps its usage data has not been checked yet, so this is a preference, not a known fact.

- A. Claude Code's session files on this machine, read offline like `~/.kiro/sessions`
- B. Output from a Claude Code command or status line that you export yourself
- C. Either, whichever is simpler once the data is looked at
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q5. [Product] Should the hours-saved estimate work the same way for Claude Code?

Today manual hours come from a rate table by scope, complexity level and stage, and actual hours come from the audit time of each stage. Neither depends on Kiro, but it is your call whether they carry over unchanged.

- A. Yes, reuse the same hours table and the same calculation unchanged
- B. Yes, but with its own settings for Claude Code
- C. Show Claude Code usage only, with no hours estimates for it
- D. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q6. [Product] Who will read the Claude Code figures?

`PRODUCT.md` names you, teammates who receive exports, and stakeholders who read the dashboard. This decides whether the exports, the team view and the dashboard are in the first version.

- A. Only you, in the command-line report
- B. You and teammates, through the `export` and `combine` files
- C. You, teammates and stakeholders, including the dashboard page
- D. Not yet defined
- X. Other (please specify)

[Answer]: C

## Q7. [Product] What should this first version leave out? (select all that apply)

The workflow plan is already chosen (`refactor`), so this asks only about the product: which things the first version should not do.

- A. Changes to the dashboard page
- B. Changes to the export file format used by `combine`
- C. Automatic price lookups (prices would be a table you maintain)
- D. Supporting any other tool beyond Kiro and Claude Code
- E. Nothing in particular, leave the boundary to Requirements Analysis
- X. Other (please specify)

[Answer]: D

## Q8. [Product] How will you know it worked?

- A. Running the report in this project shows Claude Code usage for stages that were run with Claude Code
- B. The figures match what Claude Code itself reports for the same sessions, within a stated margin
- C. Both of the above
- D. Not yet defined
- X. Other (please specify)

[Answer]: C

## Assumption Confirmation

These assumptions appear in the intent statement. Please confirm how to treat them:

- Claude Code's session files on this machine contain enough information (token counts, timestamps) to attribute usage to AI-DLC stages by time. [assumption]
- The dollar cost is estimated from a price table that the person maintains, because automatic price lookup was not requested. [assumption]
- The existing export file format can carry the new figures, or is extended in a way older exports remain readable. [assumption]

- A. Accept assumptions
- B. Convert to follow-up questions

[Answer]: A. Accept assumptions

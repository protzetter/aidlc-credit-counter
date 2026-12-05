# Requirements Analysis Questions

Intent: add a "without AI-DLC" estimate based on complexity, not just hours per intent scope.

Context from the code scan: manual hours today come only from `resolveHours` and `computeHours`, which look up a scope and stage in the rates (`src/rates.mjs`). Nothing reads a complexity signal. The export format is v2 and `combine` rejects any higher version. `intents.json` holds a `scope` per intent and no complexity.

## Q1. What does "complexity" mean for an intent?

A. A size label the person sets per intent (for example small, medium, large, extra large), where each size has a multiplier on the manual hours
B. A number measured from the intent's own AI-DLC record (for example how many stages ran and how many requirements it has), turned into a multiplier
C. A number measured from the code the intent changed (for example files and lines changed in git), turned into a multiplier
X. Other (please specify)

[Answer]: B

## Q2. Where does the person set or change the complexity of an intent?

A. In the rates file, one entry per intent (`aidlc/stage-credits-rates.json`)
B. With a flag on the command (for example `--complexity large` on `export`), recorded in the export
C. Nowhere: the tool works it out itself (only valid with Q1 B or C)
X. Other (please specify)

[Answer]: C

## Q3. How does complexity combine with the hours per scope and stage?

A. It multiplies them: manual hours = scope/stage hours x the complexity multiplier
B. It replaces them: each complexity level has its own hours per stage
X. Other (please specify)

[Answer]: B

## Q4. What happens for an intent with no complexity?

A. It counts as the middle size with a multiplier of 1, so today's figures stay the same
B. The report marks it "no complexity" and shows the figure unscaled
X. Other (please specify)

[Answer]: B

## Q5. What does the export carry, and how does `combine` use it?

A. The export stores the intent's complexity (a new format version, v3), and `combine` scales the manual hours from its own rates; v1 and v2 files still read and count as the middle size
B. The export stores nothing new; `combine` uses the complexity from its own rates file by intent name
X. Other (please specify)

[Answer]: A

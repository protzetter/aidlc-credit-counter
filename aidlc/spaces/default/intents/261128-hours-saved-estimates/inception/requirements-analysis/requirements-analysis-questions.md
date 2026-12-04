# Requirements Analysis Questions

Intent: add configurable manual-hours-without-AI-DLC estimates (stage x intent scope) to the credit report, with hours-saved as the headline metric.

Context from the code scan: export format is v1 today and combine rejects higher versions; `intents.json` carries a `scope` per intent that nothing reads yet; `report` covers all intents and `export` covers the active intent only; there is no `--rates-file` flag.

## Q1. How is "hours saved" defined?

The estimate is the hours the stage would take by hand without AI-DLC. The headline needs one definition.

A. Hours saved = manual-hours estimate minus the actual elapsed time of the AI-DLC stage (from the audit stage windows)
B. Hours saved = the manual-hours estimate itself (credits are shown separately; no subtraction)
X. Other (please specify)

[Answer]: A

## Q2. What shape does `aidlc/stage-credits-rates.json` have?

A. A table per scope: `{ "<scope>": { "<stage>": hours, ... } }`, one hours value for each stage in each scope
B. A table per scope with a default for every stage plus optional per-stage overrides: `{ "<scope>": { "default": hours, "stages": { "<stage>": hours } } }`
C. One hours value per stage plus a multiplier per scope: `{ "stages": {...}, "scopes": { "<scope>": factor } }`
X. Other (please specify)

[Answer]: B

## Q3. Where do the built-in default numbers for poc, refactor and express come from?

A. I propose a number for every stage in each of the three scopes in the requirements, and you review them at approval
B. You supply the numbers in this stage's answers (as Other)
C. One flat guess for every stage, per scope (minimal, easy to override later)
X. Other (please specify)

[Answer]: A

## Q4. What happens for a scope or stage that has no rate (for example classic, or a stage added later)?

A. It counts as 0 hours and the report marks it as "no rate" so the gap is visible
B. The report stops with an error naming the missing scope or stage
C. It falls back to a `default` entry in the rates file, and counts 0 hours if there is none
X. Other (please specify)

[Answer]: C
Clarification from the person: built-in defaults must cover all stages of the stage graph, not only the stages the three scopes use. For a scope with no table, a `default` scope table (all stages, with built-in defaults too) is used so every scope gets some hours.

## Q5. How does `--rates-file` combine with the project file and the built-in defaults?

A. Layered: built-in defaults, then the project file `aidlc/stage-credits-rates.json`, then `--rates-file`, where each later layer overrides only the values it names
B. Replace: `--rates-file` replaces the project file and the built-in defaults completely
X. Other (please specify)

[Answer]: B

## Q6. What does the v2 export carry for hours, and how does combine get them?

A. Each v2 export stores the intent's scope and the computed manual hours per stage at export time, so combine needs no rates file; v1 files show blank hours
B. Each v2 export stores only the intent's scope, and combine computes hours from its own rates (the person running combine decides the rates); v1 files show blank hours
X. Other (please specify)

[Answer]: B

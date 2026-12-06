# Requirements Analysis Questions

Intent: let the tool compute the adjusting factors itself, with a specific `adjust` option, instead of a separate step.

Context from the code scan: today the tool never computes a multiplier. `src/adjust.mjs` only reads `aidlc/stage-credits-adjustments.json` (or `--adjust-file`), limits each multiplier to 0.25 to 4.0 and applies it to the rate-table hours. Kiro writes that file by hand when asked, following `SKILL.md`, after reading the output of `aidlc-stage-credits artifacts` (per stage: record files, changed project files, commits, where the changes are). The tool has no LLM client, no dependencies, and nothing leaves the machine (NFR4, NFR5 of the earlier intents). Exports (v4) already carry a multiplier per stage, so `combine` needs no change for this.

## Q1. What form does the `adjust` option take?

A. A command `aidlc-stage-credits adjust`: it works out the multipliers and writes `aidlc/stage-credits-adjustments.json`; `report`, `export` and `combine` then use that file as today
B. A flag `--adjust` on `report` and `export`: it works out the multipliers while the command runs and writes no file
C. Both: the `adjust` command writes the file, and `--adjust` on `report` and `export` uses fresh figures without writing
X. Other (please specify)

[Answer]: A

## Q2. How does the tool work out a multiplier, with no LLM?

A. By a fixed rule over what the tool can measure for each stage (number and size of the record files, project files changed, lines changed, commits), compared with a per-stage baseline; the baselines and limits sit in the rates file and can be changed
B. By the intent's complexity level only (small, medium, large map to fixed multipliers), the same for every stage of the intent
X. Other (please specify)

[Answer]: X. An LLM is required. Follow-ups Q2a and Q2b below fix how it is reached.

## Q2a. How does `adjust` reach an LLM?

A. It runs a command-line assistant already on the machine (for example `kiro-cli` or `claude`) with the `artifacts` output and a fixed prompt, and reads the multipliers from its reply; no API key, no new dependency; the command name comes from the rates file or a flag
B. It calls an LLM API directly with Node's built-in `fetch` and an API key from an environment variable
C. It prepares and checks: it prints the stage evidence and the answer format, then reads and validates the multipliers the person's assistant gives back
X. Other (please specify)

[Answer]: A

## Q2b. Is it acceptable to drop the earlier rule that nothing leaves the machine, for `adjust` only?

A. Yes, for `adjust` only; the tool says so before it runs and asks for `--yes`; all other commands stay offline
B. No, stage content must stay on the machine
X. Other (please specify)

[Answer]: A

## Q3. What happens to multipliers already in the adjustments file (for example ones Kiro judged)?

A. Existing entries are kept; the tool fills in only the stages that have no entry
B. The tool replaces every entry it can compute, and keeps the rest
C. Existing entries are ignored while `adjust` runs; its figures are never mixed with them
X. Other (please specify)

[Answer]: B

## Q4. Which intents does it cover?

A. The active intent by default; `--intent <name>` (repeatable, as `artifacts` does) names others, and `--all` covers every intent in the space
B. Every intent in the space, always
X. Other (please specify)

[Answer]: A

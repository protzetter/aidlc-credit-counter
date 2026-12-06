# Business Overview
## Purpose
`aidlc-stage-credits` shows how many Kiro credits each AI-DLC stage consumed, so a person running an AI-DLC workflow can see where the credits went and how many hours the work saved. The first version was a proof of concept (scope `poc`, see OUTCOMES.md at the project root); the current version (1.5.0) is a packaged command-line tool (`bin` entry) with four actions: `report`, `export`, `combine`, `artifacts`.
## Business Context
- Credits come from Kiro's own `usage_summary` session records; success is an exact match with Kiro's usage figures (figures test on anonymized real records; `expected.json` has `confirmed_by_hand: true`).
- A person sees the credits and hours of all intents of the project on screen (`report`, one combined table with a subtotal per intent), can write the ACTIVE intent's figures to a JSON or CSV file (`export`, format v4), and a team lead can merge several people's exports into one team table per intent plus an hours block (`combine`).
- Hours saved: manual hours per stage minus the actual elapsed hours of the stage windows; it is a headline line above the report, and an estimate.
- Manual hours (intent `complexity-estimate`): a rates-table lookup by (scope, stage, complexity level). Complexity is measured by the tool itself: points = distinct stages with a window (bootstrap stages excluded) + requirement IDs in the intent's `requirements-analysis/traceability.json`; level `small` up to 20, `medium` up to 45, else `large`. Built-in small/large hours are half and double of medium. An intent without that file has "no complexity" and uses the medium figures.
- Content-adjusted hours (intent `content-adjusted-hours`, built): beside the rate-table figures the tool shows `adj manual h` and `adj saved h` = manual hours times a per-intent, per-stage multiplier (clamped 0.25 to 4.0, default 1) read from an adjustments file. The tool never judges content itself; Kiro (an LLM) writes the file by hand on request, following a procedure in `SKILL.md`, using the read-only `artifacts` action. Exports (v4) carry the multiplier per stage; `--no-llm-adjust` ignores the file.
- Open need (intent `adjust-option`): compute the adjusting factors directly from the tool with a specific `adjust` option, not as a separate manual step. See code-quality-assessment.md for the seams and risks.
## Key Functionality
1. Find the project (nearest folder with `aidlc/`), its active space; the report lists every intent of that space (from `intents.json`, else the folders) and reads each intent's `scope`.
2. Find the project's sessions in `~/.kiro/sessions` and read their credit records.
3. Read stage start/complete/skip windows from each intent's audit files.
4. Attribute each credit record to the stage window containing its timestamp (across all intents for `report`); the rest goes on one "outside any stage" line.
5. Measure each intent's complexity level, resolve manual hours per stage (`rates.mjs`), compute manual, actual and saved hours per intent and stage (`intents.mjs`), then apply the adjustment multipliers (`adjust.mjs`).
6. Print the hours headline (with the adjusted figure), then a table (intent with its level, stage, credits, manual h, actual h, saved h, adj manual h, adj saved h, subtotal per intent, outside line, total); `export` also writes a file for the active intent; `combine` prints a per-intent, per-person credits table and an hours block; `artifacts` lists per stage the record files, files Kiro wrote, commits and uncommitted files, so a judge can read them.
7. `SKILL.md` tells Kiro to run the tool at each stage gate and on request, to show the output unchanged, and (on request only) how to write the adjustments file.
Components: see component-inventory.md.

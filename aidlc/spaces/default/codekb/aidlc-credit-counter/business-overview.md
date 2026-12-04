# Business Overview

## Purpose
`aidlc-stage-credits` shows how many Kiro credits each AI-DLC stage consumed, so a person running an AI-DLC workflow can see where the credits went. The first version was a proof of concept (scope `poc`, see OUTCOMES.md at the project root); the current version (1.2.0) is a packaged command-line tool (`bin` entry) with three actions.

## Business Context
- Credits come from Kiro's own `usage_summary` session records; success is an exact match with Kiro's usage figures (figures test on anonymized real records).
- A person sees the credits of all intents of the project on screen (`report`, one combined table with a subtotal per intent), can write the ACTIVE intent's figures to a JSON or CSV file (`export`), and a team lead can merge several people's exports into one team table per intent (`combine`).
- The multi-intent report (intent `multi-intent-credits`, scope `express`) is built. This project holds four intents (`poc`, `refactor`, `express`, `express`; the last, `hours-saved-estimates`, is in flight). Each `intents.json` entry carries a `scope`, which the tool does not read yet.
- Open need (intent `hours-saved-estimates`): show configurable estimates of the manual hours the same work would have taken without AI-DLC (per stage and intent scope) and an hours-saved headline in the report, export and combine.

## Key Functionality
1. Find the project (nearest folder with `aidlc/`), its active space; the report lists every intent of that space (from `intents.json`, else the folders).
2. Find the project's sessions in `~/.kiro/sessions` and read their credit records.
3. Read stage start/complete windows from each intent's audit files.
4. Attribute each credit record to the stage window containing its timestamp (across all intents for `report`); the rest goes on one "outside any stage" line.
5. Print a table (intent, stage, credits to 3 decimals, subtotal per intent, outside line, total); `export` also writes a file for the active intent; `combine` prints a per-intent, per-person table.
6. `SKILL.md` tells Kiro to run the tool at each stage gate and on request and to show the output unchanged.

Components: see component-inventory.md. Gaps and risks for the hours feature: see code-quality-assessment.md.

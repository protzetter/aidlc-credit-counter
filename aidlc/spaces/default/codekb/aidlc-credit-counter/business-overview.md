# Business Overview
## Purpose
`aidlc-stage-credits` shows how many Kiro credits each AI-DLC stage consumed, so a person running an AI-DLC workflow can see where the credits went and how many hours the work saved. The first version was a proof of concept (scope `poc`); the current version (1.13.1) is a packaged command-line tool with seven actions: `report`, `export`, `combine`, `dashboard`, `artifacts`, `adjust`, `calibrate`. `report` and `combine` can write a self-contained HTML page with graphs (`--html`), and both end with a block "How the hours are worked out". `dashboard <file.html>` writes one offline page with a React app (a card per intent, progress, stage figures, the same explanation block).
## Business Context
- Credits come from Kiro's own `usage_summary` session records; success is an exact match with Kiro's usage figures (figures test on anonymized real records).
- A person sees the credits and hours of all intents of the project on screen (`report`, one table, subtotal per intent), can write the ACTIVE intent's figures to a JSON or CSV file (`export`, format v5), and a team lead can merge exports (`combine`).
- Hours saved = manual hours per stage (rates table by scope, stage and complexity level) minus actual elapsed hours of the stage windows; an estimate. Complexity is measured by the tool: points = distinct non-bootstrap stages with a window + requirement IDs in the intent's `traceability.json`; `small` up to 20, `medium` up to 45, else `large` (limits can be set in the rates file).
- Content-adjusted hours (`adj manual h`, `adj saved h`): manual hours times a per-intent, per-stage multiplier (0.25 to 4.0) from an adjustments file, filled by `adjust` through a command-line assistant.
- COCOMO II baseline (`cocomo h`): an independent estimate from lines written by Kiro in the stages; a comparison figure only. `calibrate` fits one correction factor per scope to the manual hours (`cocomo.factors`, written only with `--yes`); `cocomo.lines` can be `gross` or `net`.
- Earlier intents: `261213-hours-explanations` (explain block), `261213-cocomo-calibration` (calibrate), `261219-react-dashboard` (the `dashboard` command, version 1.13.x).
- **Current need** (intent `hours-explanation`, bugfix, brownfield): review the "How the hours are worked out" block: write "hours" instead of "h" everywhere, show the current rate table and how to change it, and make the block clearer and more explicit. Where the strings, data and tests are: api-documentation.md ("Hour labels and the rate table"), developer-scan.md of the intent record.
## Key Functionality
1. Find the project (nearest folder with `aidlc/`), its active space, and every intent of that space with its `scope`.
2. Read the project's Kiro sessions (credit records and file writes) from `~/.kiro/sessions`.
3. Read stage start, complete and skip windows from each intent's audit files; read each intent's planned stages from its `aidlc-state.md` (progress, dashboard only).
4. Attribute credits to windows, compute manual, actual, saved, adjusted and COCOMO hours, print headline, table and explanation block, optionally write the HTML page or the dashboard.
5. `export` writes one intent's figures; `combine` merges exports; `artifacts` lists per stage the record files, files Kiro wrote and commits; `adjust` asks an assistant for multipliers; `calibrate` fits COCOMO factors.
6. `SKILL.md` tells Kiro to run the tool at each stage gate and show the output unchanged; it must never create or change a rates file or `cocomo` block unasked.
Components: see component-inventory.md.

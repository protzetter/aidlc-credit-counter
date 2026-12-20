# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary reader: the person who runs AI-DLC with Kiro and wants to know what each stage and intent cost in credits and how many hours it saved. Secondary readers, confirmed: teammates who receive the page or the exported files (the `combine` team report), and managers or stakeholders who want to see what AI-DLC saved. They open a single HTML file in a browser, often shared as a file or a release attachment.

## Product Purpose
`aidlc-stage-credits` reports how many Kiro credits each AI-DLC stage used, per intent, and estimates the hours saved against what the same work would take by hand. The dashboard (`aidlc-stage-credits dashboard <file.html>`) shows all intents side by side, a progress bar per intent (stages completed out of those planned), and per-stage figures. Success: a reader can see at a glance which intents are done, what they cost, and how the hour figures were worked out.

## Positioning
It attributes Kiro credits to AI-DLC stages and intents by timestamp, and sets them against manual-effort estimates. It runs offline on the person's own data: nothing leaves the machine except the file the person chooses to share.

## Operating Context
Run from inside a project that uses AI-DLC, with Kiro sessions on the same machine. The tool reads `~/.kiro/sessions`, the project's `aidlc/` audit trail, `aidlc-state.md` per intent, and git. Output is a snapshot written at run time. The command-line tool is plain Node 22 with no dependencies; the React dashboard is built once and its bundle is committed. Releases are tagged and published on GitHub.

## Capabilities and Constraints
- Offline single HTML file: no external fonts, scripts, images or network requests.
- Data is embedded as a snapshot; the snapshot time is the newest audit time, so the same input gives the same file.
- Progress per intent comes from the planned stages in `aidlc-state.md`; an intent without it shows "progress not available".
- Hours (manual, adjusted, COCOMO) are estimates; manual hours come from a rate table by scope, complexity level and stage.
- The dashboard shows the `report` view. The team view from `combine` exports is not on the dashboard yet (undecided whether it should be).
- Terms in use: intent, stage, scope, complexity level, credits, manual h, actual h, saved h, adj manual h, cocomo h.

## Brand Commitments
The README carries a disclaimer that must stay visible: this is ongoing research and a personal project, not an official Kiro or AI-DLC product, and figures are indicative only. No logo or brand assets exist.

## Evidence on Hand
- `dashboard.html` at the project root: a sample page generated from this project's 15 intents (may be deleted).
- `README.md`, `aidlc-stage-credits/README.md` and `docs/estimation_user_manual.md` describe the figures and commands.
- `aidlc/spaces/default/intents/261219-react-dashboard/` holds the requirements and decisions for the dashboard.
- No user research, testimonials or usage statistics exist; do not invent any.

## Product Principles
- Show the estimate as an estimate: every hours figure can be traced to how it was worked out, and the disclaimer stays visible.
- Offline and self-contained: the page opens from disk and sends nothing anywhere.
- Intents first: the overview answers "where does each intent stand and what did it cost" before any per-stage detail.
- Readable by people who did not run the tool: teammates and stakeholders get plain words, not internal slugs alone.

## Accessibility & Inclusion
Required standard (confirmed): WCAG 2.1 AA contrast, full keyboard use, text equivalents for charts and progress, state never shown by colour alone, usable from 360 px to 1920 px wide, colour-blind-safe palette.

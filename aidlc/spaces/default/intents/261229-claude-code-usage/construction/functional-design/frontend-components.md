# Frontend Components

Changes to the React dashboard (`aidlc-stage-credits/dashboard/src/`). The page stays one offline file; the app reads the embedded JSON. Rules: BR5.1 to BR5.3, BR3.1, BR3.4, BR3.5, BR3.9.

## Component changes

| Component | Today | Change |
|-----------|-------|--------|
| `Header` | Headline figures | Add the estimated cost line: grand total in dollars, with its Kiro and Claude Code parts and the `partial` label when set |
| `IntentCard` | Scope, level, progress, stage marks, credits, hours saved | Show credits only if Kiro data exists in the run, tokens and dollars only if Claude Code data exists, and the grand total in dollars; show `partial` with the unpriced count when set |
| `IntentList` | Search and ordering (name, progress, credits, hours saved) | Add ordering by total dollars; keep the existing orderings; credits ordering uses Kiro credits and puts `n/a` last |
| `IntentDetail` | Stage table with figures, UTC timeline, explanation | Add the tool columns by the same rule as the card; under each Claude Code stage a collapsible list of models with tokens, dollars (or `no price`) and record count |
| `Explanation` | HTML from the command, shown as is | No change in the component; the HTML gains the part on Claude Code figures (BR5.3) |
| `model.js` | Data helpers | Helpers for tokens and dollars formatting, `n/a`, the partial label, and sorting by total dollars |

## Data the app reads (per intent)

`credits`, `tokens`, `dollars`, `grand_total_dollars`, `partial`, `unpriced_records` (each `null` when a tool has no data), and per stage the same fields plus `models: [{model, tokens, dollars, records}]`. At the top: the credit cost used and which tools are present.

## Interaction flows

- Open the page: the header shows the cost line; cards show the figures of the tools present.
- Select a card: the detail view opens with the stage table; pressing a stage's models control opens or closes its list. The control is a button, reachable and operable by keyboard, and states open or closed in text.
- Order the list by total dollars: the order and the ordering key are announced in text.

## Display rules

- A missing figure shows `n/a`, never 0 (BR3.5).
- Dollar figures show cents and say estimate in the heading or the caption (BR2.4).
- `partial` and `no price` are words, not only colour or an icon (BR3.9, FR5.4).
- Charts, if any are added for tokens or dollars, carry a text title, a description and the values in text, like the existing charts.
- The layout works from 360 px to 1920 px wide: the stage table scrolls inside its own frame, as the existing wide tables do.

## Validation

No form inputs are added. The only user input stays the search box and the ordering control.

## API integration points

None. The data arrives in the embedded JSON block, built by the command (`dashboard.mjs`), with `<`, `>`, `&` and the line separators escaped as today.

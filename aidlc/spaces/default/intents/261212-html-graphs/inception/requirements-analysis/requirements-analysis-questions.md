# Requirements Analysis Questions

Intent: "we need graphs, not just a mere copy of the terminal report" (the HTML page written by `report --html` and `combine --html` in 1.8.0 holds the same tables as the text).

Context from the code: the page is built by `reportHtml` (in `intents.mjs`) and the combine page (in `actions.mjs`) with `renderTable` and `renderPage` (in `html.mjs`), from the same data model as the text. The data is per intent and stage: credits, `manual h`, `actual h`, `saved h`, `adj manual h`, `cocomo h` (a share of the intent figure, often far larger than the other hours), `adj saved h`, plus the intent's complexity level, the "outside any stage" credits, and for `combine` per person. Each stage has audit windows with start and end times. The page has no script and no outside resource (a decision of the 1.8.0 work, to keep it offline and safe to share). A chart needs a way to draw: inline SVG needs no script and no library.

## Q1. Which graphs?

Pick the set; each graph is for the data on the page (all intents, or the ones chosen with `--intent`).

A. Credits per intent as a bar chart, and for each intent a bar chart of credits per stage
B. Hours per intent compared side by side: `actual h`, `manual h`, `adj manual h` and `cocomo h` as grouped bars, and `saved h` per intent (the headline numbers at a glance)
C. A timeline: for each intent, its stages as bars along time (from the audit windows), so you can see where the hours went
D. A and B together (credits and hours charts), without the timeline
E. A, B and C (all three)
X. Other (please specify)

[Answer]: E

## Q2. How are the graphs drawn?

A. Inline SVG written by the tool: no script, no library, no outside resource; it works offline and in any browser; hovering shows the exact value (an SVG title); not interactive otherwise
B. Inline SVG plus a little script for interaction (click a legend entry to hide a series, hover tooltips); still one file and no outside resource
C. A charting library loaded from the internet (for example Chart.js from a CDN): richer, but the page then needs a network and loads code from a third party
X. Other (please specify)

[Answer]: B

## Q3. Which page gets the graphs?

A. `report --html` only; the `combine` page keeps its tables
B. Both `report --html` and `combine --html` (for `combine`: credits and hours per person and per intent, as the data allows)
X. Other (please specify)

[Answer]: B

## Q4. What happens to the tables?

A. The graphs come first and the tables stay below them (the figures can still be read exactly and copied)
B. The graphs replace the big stage table; only the intent subtotals and the total remain as a small table
C. Graphs only, with no tables
X. Other (please specify)

[Answer]: B

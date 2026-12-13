# Requirements: graphs on the HTML pages

## Intent Analysis

The pages written by `report --html` and `combine --html` (1.8.0) only repeat the terminal tables. The person wants graphs. From the answers: all three kinds (credits, hours and a timeline) are drawn as inline SVG with a little script for interaction, on both the `report` and the `combine` page, and the graphs replace the large stage table: only a small table of intent subtotals and the total stays. The text output and every figure stay as they are.

Type: change of an output of an existing package (brownfield), in `aidlc-stage-credits/`. Complexity: standard.

## Functional Requirements

### FR1 The page layout
- FR1.1 The `report` page shall hold, in this order: the headline and the intents, sessions and credit-records line; a small summary table (one row per intent with its credits, `manual h`, `actual h`, `saved h`, `adj manual h`, `cocomo h` and `adj saved h`, the "outside any stage" credits, and the TOTAL row); the graphs of FR2; and the limited-multiplier footnote when the text prints it.
- FR1.2 The `combine` page shall hold, in this order: the headline with its notes; a small summary table (one row per intent and person with the hours columns, and the `TEAM TOTAL` row); the graphs of FR3; and any note the text prints about files left out or skipped.
- FR1.3 The large stage-by-stage table of 1.8.0 is no longer on either page. Stage-level figures are in the graphs (value labels and hover text).
- FR1.4 The options are unchanged: `--html <file>`, `--html=<file>` and `--force`, with the same rules for an existing file, a failed write and an error; the text output is byte-identical to today.

### FR2 Graphs on the `report` page
- FR2.1 Credits per intent: a bar chart with one bar per intent and one bar for "outside any stage".
- FR2.2 Credits per stage: for each intent, a bar chart with one bar per stage that has credits above zero.
- FR2.3 Hours per intent: grouped bars, one group per intent, with a bar for each of `actual h`, `manual h`, `adj manual h` and `cocomo h`; the `cocomo h` bar is left out when the intent has no figure (not drawn as zero).
- FR2.4 Saved hours per intent: one bar per intent for `saved h` and one for `adj saved h`; a negative value is drawn to the left of the zero line.
- FR2.5 Timeline: for each intent, its stages as horizontal bars along a time axis from the earliest stage start to the latest stage end of that intent, built from the intent's audit windows. A stage with several windows has several segments. A window still open ends at the audit's last time, as in the hours figures. A bar is at least 2 pixels wide so that a short stage can be seen; its hover text gives the stage, start, end (UTC) and hours.

### FR3 Graphs on the `combine` page
- FR3.1 Credits per intent and person: a bar chart with one group per intent and one bar per person.
- FR3.2 Hours per intent and person: grouped bars of `actual h`, `manual h`, `adj manual h` and `cocomo h` (the `cocomo h` bar is left out when the figure is missing), and `saved h` and `adj saved h` as in FR2.4.
- FR3.3 Elapsed hours per stage: for each intent, a bar chart of the elapsed hours per stage (summed over the people, from the exports). There is no timeline on this page: an export file holds no stage times.

### FR4 How the graphs are drawn
- FR4.1 Every graph is inline SVG written by the tool into the page. The page stays one file with no outside resource: no external stylesheet, font, image, script or network request.
- FR4.2 A graph has a title, labelled axes with tick values, a zero baseline, and a value label on or next to each bar; hovering a bar shows its exact value (and name) as an SVG title.
- FR4.3 The page carries a small script, inline, that does only this: a legend entry is a button that shows or hides its series, and the axis and the bars are redrawn for the visible series (so hiding the large `cocomo h` bars makes the other bars readable). The script uses no network, no storage and no library.
- FR4.4 With the script off or failing, every graph is still fully drawn with all its series visible, and the page reads correctly.
- FR4.5 A missing value (`n/a`) is not drawn and is not treated as zero; a legend note says "no bar means no figure".
- FR4.6 All text from the data (intent, stage and person names) is escaped in the SVG, the hover text, the labels and the script data.

### FR5 Accessibility
- FR5.1 Each graph has `role="img"` with an accessible name (its title) and a short description (what is plotted and the largest value), and the legend buttons are real `button` elements that can be used with the keyboard and show their state (`aria-pressed`).
- FR5.2 Colour is never the only carrier of meaning: series are told apart by a legend with its own labels and by position in the group, the palette is chosen to be distinguishable with common colour-vision differences, and text has sufficient contrast on its background.
- FR5.3 The summary table keeps real table structure (caption, header cells with `scope`).

### FR6 Output rules
- FR6.1 The same input shall give a byte-identical page. The page holds nothing taken from the clock; the timeline times are those of the audit.
- FR6.2 Each intent's stage charts (FR2.2, FR2.5, FR3.3) sit in a `details` element that is open, so a page with many intents can be collapsed.
- FR6.3 The page holds no more than what the text output holds (names of intents, stages and persons, hours, credits, and the stage times of the audit): no path, prompt, requirement text or other data.

### FR7 Documentation and version
- FR7.1 `README.md`, `SKILL.md` and the root `README.md` shall describe the graphs, the summary table, the legend buttons, the timeline and what it needs, and that the page needs no network.
- FR7.2 The package version shall be raised for the changed page.

## Non-Functional Requirements

- NFR1 Compatibility: the text output, the figures, every file format and the options are unchanged; only the content of the HTML pages changes.
- NFR2 Determinism: the same input gives byte-identical text and HTML.
- NFR3 Privacy: as FR6.3; nothing leaves the machine; the page makes no network request.
- NFR4 Verifiability: each requirement FR1 to FR7 has at least one automated test that fails when it is broken; tests read the SVG structure (bars, values, axes, titles) from the generated page, not a picture. The existing tests stay green except where the 1.8.0 page tests (stage table on the page) are replaced by FR1 to FR6 tests.
- NFR5 Zero runtime dependencies and Node 22 or later; the SVG and the script are built with plain strings.
- NFR6 Size and speed: a page for all intents of this project is generated in under a second and is at most a few hundred kilobytes.
- NFR7 The script is small and plain (no `eval`, no inline event-handler attributes); its data comes from the page itself.

## Constraints

- No outside resource and no library (answer Q2 B); one self-contained file.
- Hours figures are estimates and the page keeps labelling them so.

## Assumptions

- A1 [Q2] The "no JavaScript" rule of the 1.8.0 page (FR4.1 of intent `261206-html-report`) is replaced: a small inline script is now allowed, for the legend buttons only. Everything else of that rule stays (no outside resource, no network).
- A2 [Q1, Q3] `combine` has no timeline because export files hold no stage times; elapsed hours per stage stands in for "where the hours went".
- A3 [Q4] With the stage table gone, an exact stage-level value is read from the value label or the hover text; there is no separate stage table, and the text output still has it. A reader who needs the full table uses the text report.
- A4 A shared linear axis is used for a chart; `cocomo h` is often far larger than the other series, so the legend buttons (FR4.3) are how a reader makes the others readable. No logarithmic scale.
- A5 Timeline times are shown in UTC, from the audit's timestamps.
- A6 The version goes to 1.9.0 (the page changes visibly). The person confirms at approval.
- A7 Bar charts are horizontal for stage and intent names (long labels), the timeline is horizontal; the hours and saved-hours charts are grouped horizontal bars as well.

## Out of Scope

- Image export (PNG), print styles, dark mode, animation, zoom and pan, a logarithmic scale and an interactive sort.
- Graphs in the text output, in `export` or in `artifacts`.
- Any change to the figures or the text output.

## Open Questions

- None blocking. A3, A4 and A6 need the person's confirmation at approval.

## Sources

- [desc] Initial description: we need graphs, not just a mere copy of the terminal report.
- [Q1] All three: credits, hours and a timeline.
- [Q2] Inline SVG plus a little script (legend buttons); no outside resource.
- [Q3] Both the `report` and the `combine` page.
- [Q4] The graphs replace the large stage table; the small summary table stays.
- [assumption] A1 to A7 above.

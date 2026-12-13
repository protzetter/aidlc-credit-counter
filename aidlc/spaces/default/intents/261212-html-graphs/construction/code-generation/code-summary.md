# Code Summary: graphs on the HTML pages (1.9.0)

## What was built

The pages written by `report --html` and `combine --html` now show graphs instead of a copy of the terminal table. The text output is unchanged byte for byte.

- `aidlc-stage-credits/src/charts.mjs` (new): pure, clock-free chart functions.
  - `niceTicks(min, max)`: a round axis scale.
  - `barChart(...)`: horizontal bars, one or several series, a zero line, negative values to the left, a value label and hover text per bar, `role="img"` with a title and description, and no bar for a missing value (with the note "No bar means no figure.").
  - `timelineChart(...)`: one row per stage with UTC times; segments are at least 2 px wide.
  - `legend(...)`: buttons with `aria-pressed`.
  - `PALETTE` / `SERIES_COLOURS`: Okabe-Ito.
  - `CHART_CSS` and `CHART_SCRIPT`: the one inline script, which toggles a series and rescales with the same `niceTicks`. It uses no `eval`, no network, no storage and no inline handlers.
- `src/html.mjs`: `renderPage` takes optional `css` and `script`, and writes a `<script>` block only when a script is given.
- `src/intents.mjs`: `reportModel` also returns plain numbers per intent (`data`). `reportHtml` writes:
  - a summary table;
  - charts of credits, hours (actual and the three manual estimates) and hours saved per intent;
  - per intent, inside an open `details`: credits per stage and a timeline from the audit windows.
- `src/actions.mjs`: `runReport` passes the audit windows. `combineHours` returns per-intent, per-person numbers. `combineHtml` writes a summary table, charts of credits, hours and hours saved per intent and person, and per intent the elapsed hours per stage summed over people. It has no timeline, because exports hold no stage times.
- `package.json` is 1.9.0. `README.md`, `SKILL.md` and the root `README.md` describe the graphs.

## Tests

- `test/charts.test.mjs` (new, 8 tests): scale, bars on a shared scale, missing and negative values, escaping, accessibility attributes, timeline placement, script content rules, a fake-DOM run of the legend script (hide rescales, press again restores), and deterministic output.
- `test/html.test.mjs`: the 1.8.0 page tests that expected the stage table and "no script" were replaced with tests of the new layout. The `--html` file rules (option forms, usage error, `--force`, atomic write, missing folder, nothing written on failure) are still tested.
- `test/cli.test.mjs`: the version assertion is now 1.9.0.
- Full suite: 184 of 184 pass. `npm pack --dry-run`: 18 files, 1.9.0.

## Live check (on this project, scratch files removed afterwards)

- `report --html`: 27 charts (3 overview, plus a stage chart and a timeline for each of 12 intents), 1 `<script>`, 1 table, no `<link`, `<img`, `http` or `on...=` attributes. 118 kB, 0.23 s.
- `combine --html` with two exports: 4 charts, 1 `<script>`, no timeline, no outside reference. 19 kB, 0.03 s.
- The text output of `report` was identical to the baseline captured before the change.

## Not verified

- The page was not opened in a real browser. The legend script was run only in a fake DOM in Node, so the visual layout and the real click behaviour are unchecked.

## Notes

- The developer agent was dispatched twice for this build. Both times it reported success (192 and then 195 tests) but wrote nothing to disk. The code above was written directly in this conversation and checked on disk.

# Code Summary: HTML form of `report` and `combine` (aidlc-stage-credits 1.8.0)

## What was built

`report --html <file>` and `combine --html <file>` (also `--html=<file>`) print the text exactly as before and also write one self-contained HTML5 page with the same content. The page has inline CSS, no script, no link, no image and no outside resource, no date or time, and escaped names. It uses real tables (a caption, header cells with `scope`, numbers right-aligned), a `lang` attribute, a viewport tag and a title. An existing file is replaced only with `--force` (as for `export`).

## Files created (in `aidlc-stage-credits/`)

- `src/html.mjs`: `escapeHtml`, `renderTable` and `renderPage`, built with plain strings and no dependency.
- `test/html.test.mjs`: 4 tests (the page shell and escaping, the report model and page, the write rules for `report`, the `combine` page).

## Files modified

- `src/intents.mjs`: `formatWithHours` is split into `reportModel` and a text renderer (the text is byte-identical), and `reportHtml` is added.
- `src/actions.mjs`: the combine output is split into a model, a text renderer and an HTML renderer; `writeHtmlFile` is added; `runReport` and `runCombine` take `html` and `force`.
- `src/cli.mjs`: `--html` and `--force` are parsed for both commands; `USAGE` lists them.
- `package.json`: version 1.8.0.
- `README.md`, `SKILL.md` and the root `README.md`: the new options, what the page holds, that it is a plain file you open or share yourself, and that nothing is uploaded.
- Tests: one new test in `cli.test.mjs` and one in `actions.test.mjs`; the version assertion expects 1.8.0.

## Key decisions

- A write without `--force` uses a hard link from the temporary file, so it never replaces a file that appeared after the existence check; a forced write uses a rename. If hard links are not available it falls back to a check and a rename.
- A refused or failed write still prints the figures on screen, puts the message on standard error and exits 1. A `combine` with no usable file writes no page.
- `--html` and `--force` also work as the first argument (for example `aidlc-stage-credits --html out.html`), like `--intent`.
- Before any change, the text output of six fixed report and combine scenarios was captured (one intent, two intents, a rates file, a v5 export, a mixed set with a skipped file, v1 only); after the split all six were identical. A test with fixed expected strings keeps that.
- On the report page the intent name appears only on the first row of its group, as in the text.

## Test coverage

176 tests, all passing (170 before; 6 new). A live `report --html` on this project wrote a 3.9 KB page with no `<script`, `<link`, `<img` or `http`; a second run without `--force` was refused with the message `... exists; use --force to replace it.` `npm pack --dry-run` builds 1.8.0 with 17 files.

## Tests written but not run

None. The page was read, not opened in a browser; no accessibility checker or screen reader was run.

## Deviations from the plan

None that change behaviour.

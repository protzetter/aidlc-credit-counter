# Code Quality Assessment
## Quick ratings
| Aspect | Rating | Evidence |
|---|---|---|
| Naming clarity | good | descriptive modules and functions; BR/FR/NFR tags tie code to requirements |
| Function size | good | small functions; `runAdjust`, `runCombine`, `combineHours`, `combineHtml`, `reportModel`, `reportHtml` are the longest (about 60 to 120 lines) |
| Error handling | good | every action returns a message and exit code; rates, cocomo and adjustments file errors name file and field; bare `catch {}` skips unreadable sessions, audit shards and lines silently |
| Test presence | good | `node:test` files for every module incl. cocomo, html and charts, plus a figure check on anonymized real records; counts not re-verified this run |
| Duplication | fair | hours columns and notes are owned by several renderers (see below); two attribution paths; per-action option loops in `cli.main` |
| Dead code | good | none noticed |
## Tests, lint, CI, docs
- Tests: `node:test`, offline and synchronous, temp-folder fixtures; no coverage config. Layout tests pin exact output: `hours.test.mjs` (header-row regex `intent stage credits manual h actual h saved h adj manual h cocomo h adj saved h`, `subtotal` and `TOTAL` lines, and no `cocomo h:` line under the table), `intents.test.mjs` (exact table layout), `html.test.mjs` (headline escaped literally via `hoursHeadline`, series titles, `No bar means no figure.`).
- Lint/format: none found. CI: `test.yml` runs `npm test` on Node 22.
- Docs: README.md and SKILL.md describe hours, rates, complexity, adjustments, COCOMO, `adjust`, `artifacts`, `--html` and export v5; JSDoc on most exports.
## Seams for explaining manual hours and cocomo hours (intent `261213-hours-explanations`)
1. **What is explained today**: only in README.md (`## Hours saved (estimate)`, `### COCOMO II baseline`, `### Content-adjusted hours`, `### Complexity`) and SKILL.md. The report output carries the column names, the headline (manual minus actual, with no-rate, no-complexity and adjusted notes) and, only for a clamped multiplier, one footnote line. `cocomo h` has no mention in the headline, the footnote or the page notes. Details with exact strings: developer-scan.md.
2. **Text report**: `formatWithHours` prints `head`, the body, and the footnote line (`model.footnote`, a single string or null) from `reportModel` (intents.mjs). One new note could extend or accompany that footnote; extra lines after the table do not disturb the anchored row regexes, but the tests forbid a `cocomo h:` line shape (`/^\s*(\S+: )?cocomo h:/m`), so wording of any new line must avoid starting with `cocomo h:`.
3. **HTML page**: `reportHtml` passes `notes: model.footnote ? [model.footnote] : []` to `renderPage` (paragraphs at the end); `combineHtml` builds its own `notes` array. Sections are free-form HTML strings, so a `details` block or an `h2` section is possible; `renderPage` escapes `headline` and `notes` text.
4. **Export and combine text**: `reportText` (export) prints one `Hours (estimate): ...` line without cocomo; `combineHoursText` ends with an optional `note` line. Each needs its own explanation placement.
5. **Values to quote**: manual hours rules come from `rates.mjs` (scope stage, scope default, default scope, level factors 0.5 and 2, `no rate`), levels from `complexity.mjs` (20 / 45, overridable by the rates file `complexity`); COCOMO from `cocomo.mjs` (`DEFAULT_COCOMO`, formula in `cocomoHours`, once-per-intent split in `allocateCocomo`). The settings in effect can be overridden by the rates file (`loadRates` returns `cocomo`), and `combine` cannot know an export author's settings, so a fixed text should talk about the defaults or the formula and say so.
6. **Zero dependencies and read-only**: text added to output must not need a new package; the page must stay self-contained and deterministic (no date).
## Technical debt and other findings
1. **Dependence on Kiro's undocumented session format**: a format change gives silent zeros, an empty changed-file list or `n/a` cocomo figures; no format guard.
2. **Audit parsing assumes field order** (Timestamp, Event, Stage on consecutive lines).
3. **Attribution limits**: credits between stages land on "outside"; the running stage shows 0 until its turn ends; `export` credits use `now` for open windows while `report` ends them at the audit's last time; hours use the no-`now` windows.
4. **Elapsed hours are wall clock**: includes idle time, so `actual h` and `saved h` are noisy (may be negative).
5. **COCOMO size is partial**: only lines added by Kiro's three write tools count (a whole-file `fs_write` adds every line again each time it is rewritten; tests and docs count; shell-made changes do not); README states that COCOMO II was calibrated on about 2 KLOC and up and that no calibration against this team's hours has been done.
6. **Hard-coded values**: the built-in hours table in `rates.mjs`, limits 20 / 45, multiplier range 0.25 to 4.0 (also in exportfile.mjs), COCOMO tables in `cocomo.mjs` (duplicated as tables in README.md, so they can drift), the `outside a stage` vs `outside any stage` labels.
7. **Path matching**: session paths are compared as strings after trimming trailing `/`.
8. **Coverage gap of this scan**: `actions.mjs` after `collectStageEvidence` (`runArtifacts`, `runAdjust`), `project.mjs`, `charts.mjs` internals and `cli.mjs` option loops were not read in full.

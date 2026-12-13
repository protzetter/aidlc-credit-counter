## Developer Code Scan Results

Focused scan for intent `261213-hours-explanations`: explain the manual hours and the cocomo hours in the report. Head commit `b25269fcf7d3d1bfefea2b85209b4f6bc98eccb4`; package version 1.9.0.

### Scan Coverage
- **Analyzed deeply**:
  - `aidlc-stage-credits/src/rates.mjs`, `cocomo.mjs`, `complexity.mjs`, `adjust.mjs`, `intents.mjs`, `changes.mjs`, `html.mjs`, `exportfile.mjs`
  - `aidlc-stage-credits/src/actions.mjs` (read up to the start of `collectStageEvidence`; the `artifacts`/`adjust` tail was cut off by the read limit)
  - `aidlc-stage-credits/README.md`, `aidlc-stage-credits/SKILL.md`, `aidlc-stage-credits/package.json`
- **Skimmed only**: `src/charts.mjs` (exports, series colours, `barChart` signature and note logic by grep), `src/cli.mjs` (usage text by grep), `src/lib.mjs`, `src/project.mjs`, `src/assistant.mjs` (exports by grep), `bin/aidlc-stage-credits.mjs` (listed), `test/*.test.mjs` (grep for cocomo only), `test/fixtures/` (listed)
- **Left out**: `.kiro/`, `aidlc/` (except the existing codekb store), `.claude/`, AI-DLC blocks of `AGENTS.md`/`.gitignore`, `node_modules`/build output (none present); no tests or programs were run

### Packages Found
- `aidlc-stage-credits` — Node ESM CLI tool + Kiro skill — JavaScript (.mjs) — credits and hours per AI-DLC stage; private, version 1.9.0

### Build System
- **Type**: none (plain ESM); `npm test` = `node --test test/*.test.mjs`
- **Config Files**: `aidlc-stage-credits/package.json`
- **Build Dependencies**: none

### APIs Discovered
- CLI — `bin/aidlc-stage-credits.mjs` / `src/cli.mjs` — actions `report`, `export`, `combine`, `artifacts`, `adjust`; options include `--rates-file`, `--adjust-file`, `--no-llm-adjust`, `--html`, `--force`
- Rates file — `aidlc/stage-credits-rates.json` or `--rates-file` — scopes plus reserved keys `complexity`, `assistant`, `cocomo`
- Export file v5 — JSON/CSV — per-stage `multiplier` and `cocomo_hours`; manual hours are NOT stored

### Frameworks & Libraries
- None third-party; Node built-ins only (Node >= 22)

### Test Coverage
- **Test Directories**: `aidlc-stage-credits/test/` (17 files incl. `cocomo.test.mjs`, `complexity.test.mjs`, `hours.test.mjs`, `html.test.mjs`, `charts.test.mjs`)
- **Test Frameworks**: `node:test`
- **Coverage Config**: absent

### Code Quality Indicators
- **Linting**: none found
- **CI/CD**: `.github/workflows/test.yml`, `release.yml` (not opened this run)
- **Documentation**: README.md and SKILL.md are detailed; JSDoc on most exports; the generated report itself carries almost no explanation of manual or cocomo hours

### Technical Debt Signals
- Three printers own the hours columns separately: `formatWithHours`/`reportModel` (`src/intents.mjs`), `reportText` (`src/actions.mjs`), `combineHours`/`combineHoursText` (`src/actions.mjs`); plus two HTML builders (`reportHtml` in `intents.mjs`, `combineHtml` in `actions.mjs`). Any added explanation must be placed in each, and tests pin exact layouts (`hours.test.mjs` regexes on the header row and the totals, `html.test.mjs`).
- Headline text is pinned by tests through `hoursHeadline` (`html.test.mjs` includes `escapeHtml(hoursHeadline(hours.total))`).

## Manual hours: where computed
- Table: `src/rates.mjs` `TABLE` (Appendix A; columns express, poc, refactor, default); `SCOPE_DEFAULTS` = express 3, poc 1.5, refactor 3, default 6 for unlisted stages. `BUILT_IN_RATES` built by `buildDefaults()`; built-in `small` = 0.5 x medium and `large` = 2 x medium for every stage and default (0 stays 0). The scope's own `default` and `stages` are the `medium` level. Note: `code-generation` 89.6 / 44.8 / 89.6 / 134.4 and `deployment-execution` 11.2 / 5.6 / 11.2 / 22.4 (express / poc / refactor / default).
- Source precedence: `loadRates({projectDir, ratesFile})`: `--rates-file` replaces everything; else `aidlc/stage-credits-rates.json` replaces the built-ins; else built-ins. No merging. A file holding only `cocomo`/`assistant` keeps the built-in hours (`withAssistant`).
- Per stage: `resolveHours(rates, scope, stage, level)`: level `stages` value, else level `default`, else medium chain (scope stage, scope default, `default` scope stage, `default` scope default), else 0 with `noRate: true`.
- Level: `src/complexity.mjs` `complexityPoints` = distinct stages with a window (not `workspace-scaffold`, `workspace-detection`, `state-init`) + requirement ID count; `levelFor`: small <= 20, medium <= 45, else large (`DEFAULT_LIMITS`, overridable by rates file `complexity`). ID count from `inception/requirements-analysis/traceability.json` via `readRequirementIdCount`; `levelOfIntent` in `actions.mjs` returns null (no complexity, medium figures) without it.
- Rows: `computeHours` in `src/intents.mjs` gives `{intent, scope, level, stage, manual, actual, saved, noRate, cocomo}`; actual = sum of audit stage windows in hours; saved = manual - actual.
- Adjusted manual: `src/adjust.mjs` `applyAdjustments`: `adjManual = manual x multiplier` (multiplier from `aidlc/stage-credits-adjustments.json` or `--adjust-file`; default 1; clamped 0.25 to 4.0, `clamped` flag; `--no-llm-adjust` = 1); `adjSaved = adjManual - actual`.
- `combine`: `combineHours` in `actions.mjs` recomputes manual hours from rates in effect + each export's scope and complexity (v3+) via `resolveHours`; adjusted = manual x exported multiplier (1 with `--no-llm-adjust` or for v1 to v3); `no rate` flag appended to the manual cell.

## COCOMO hours: where computed
- Size: `src/changes.mjs` `writeSize` (fs_write/fs_append add lines of `text`; str_replace adds lines of `newStr`, removes lines of `oldStr`), `parseFileWrites` from Kiro session text, `projectRelative` drops top folders `aidlc`, `.kiro`, `.git` and paths outside the project; `stageCodeLines` = sum of `added` for files written inside the stage's windows (tests and docs count). `stageSizes(audits, writes, root)` in `intents.mjs`. Git is not used. Stage without lines: null; no writes at all: every stage `n/a`.
- Formula: `src/cocomo.mjs` `cocomoHours(lines, settings)`: `PM = A x (lines/1000)^B x product(effort multipliers)`, `B = 0.91 + 0.01 x sum(scale factors)`, hours = PM x `hoursPerPersonMonth`. Defaults `DEFAULT_COCOMO`: A 2.94, all nominal (scale sum 18.97 so B = 1.0997; multipliers 1.00), 152 h/person-month. Tables `SCALE_FACTORS` (PREC, FLEX, RESL, TEAM, PMAT) and `EFFORT_MULTIPLIERS` (17 names), ratings `very_low` to `extra_high`; `null` = no value, refused.
- Allocation: `allocateCocomo(sizesByStage, settings)`: figure = `cocomoHours(total lines of stages that have lines)` once per intent; each stage share = figure x lines / total; stages without lines get null; intent without lines gets null. Called from `computeHours` (cocomo option `{settings, sizes}`); row field `cocomo`; `total.cocomo` is the sum.
- Settings: rates file reserved key `cocomo` (`a`, `hours_per_person_month`, `scale`, `multipliers` by rating name) parsed by `parseCocomo`, returned by `loadRates` as `cocomo` (always present: file block or defaults). Not merged across layers.
- Not used for: `saved h`, `adj saved h`, headline.
- Export: `runExport` stores `cocomo_hours` per stage (v5; null when none). `combine` shows `cocomo h` from the stored values only (sum of stored shares per person/intent; `n/a` when none), never recomputed, `--rates-file` does not change it.

## Where printed: exact current wording
Text report (`runReport` in `src/actions.mjs`, `formatWithHours` in `src/intents.mjs`):
- Headline (`hoursHeadline`): `Estimated hours saved: <h> h (manual <h> h minus actual <h> h; an estimate).` then optionally ` Leaves out N stage(s) without a rate.` and ` N intent(s) had no complexity; its/their manual hours are the unscaled medium figures.` and ` Adjusted: <h> h saved (manual <h> h).`. It never mentions cocomo.
- Counts line: `Intents: N   Sessions: N   Credit records: N`.
- Header columns (`reportModel`): `intent  stage  credits  manual h  actual h  saved h  adj manual h  cocomo h  adj saved h`. Intent label `<intent> (<level>)` or `(no complexity)`. Manual cell `<h> no rate` when no rate. Adjusted cell gets `*` when clamped. Cocomo cell `n/a` when no figure. Rows per stage, a `subtotal` line per intent, `outside any stage` (credits only), `TOTAL`. cocomo shows a value only on stage rows with lines and on the subtotal/TOTAL rows (sum of shares).
- Footnote (only when a multiplier was clamped): `* multiplier limited to the 0.25 to 4.0 range.` There is no footnote or note for manual hours or cocomo h.
- `export` stdout (`reportText`): headline, `Intent: <intent> (<level|no complexity>)   Sessions: N   Credit records: N`, credits table, `Hours (estimate): manual X, actual X, saved X; adjusted manual X, adjusted saved X` (no cocomo), then `Export written to <file>`.
- `combine` hours block (`combineHours`/`combineHoursText`): headline (`hoursHeadline`, or `Estimated hours saved: not available (no export has hours).`), columns `intent  person  scope  complexity  manual h  actual h  saved h  adj manual h  cocomo h  adj saved h`, rows, `TEAM TOTAL`, note `N file(s) left out of the hours figures (v1 exports have no scope or hours).` when v1 exports exist.
HTML page (`--html`; `reportHtml` in `intents.mjs`, `combineHtml` in `actions.mjs`, shell `renderPage` in `html.mjs`):
- Page title `Stage credits report` / `Stage credits combined report`; paragraphs of headline (+ counts line for report); a summary table (caption `Credits and estimated hours per intent` / `Estimated hours per intent and person`) with the same column heads; `<h2>Credits</h2>`, `<h2>Estimated hours</h2>`, `<h2>Per intent</h2>` (combine: `Elapsed hours per stage`) sections; notes at the end (report: only the clamp footnote; combine: the v1-left-out note and the ignored-files list).
- Chart titles: `Hours per intent: actual and the three manual estimates` (combine: `Hours per intent and person: actual and the three manual estimates`) with series labels `actual h`, `manual h`, `adj manual h`, `cocomo h` (colours from `SERIES_COLOURS`: actual #E69F00, manual #0072B2, adjManual #009E73, cocomo #CC79A7); second chart `Estimated hours saved per intent` with `saved h`, `adj saved h`. `missingNote: true` on the hours chart adds the sentence `No bar means no figure.` when a value is missing (for example no cocomo). Chart descriptions are auto-generated from series labels. `renderPage` takes `headline` and `notes` lists, so a new explanation block has natural places: a new `notes` entry, a new section, or a `details` element.

## Which explanations already exist
- `aidlc-stage-credits/README.md` (~141 lines): section `## Hours saved (estimate)` (what manual hours are, scope-based lookup, built-ins, rates-file layering, fallback chain, `combine` recomputation), `### COCOMO II baseline (cocomo h)` (size, formula, defaults and the 10 KLOC example about 36.99 PM / 5,622 h, once-per-intent allocation, the B above 1 note, the "rough reference below about 2 KLOC" caveat, optional `cocomo` block, the full published scale-factor and multiplier tables, export/combine behaviour), `### Content-adjusted hours`, `### Complexity` (points and limits).
- `aidlc-stage-credits/SKILL.md`: bullets on the headline, `--rates-file`, complexity, content-adjusted hours and a `cocomo h` column bullet; it tells Kiro to show the output unchanged.
- In the generated report/page: none beyond the column names, the headline (which explains manual minus actual, and notes on no rate, no complexity, adjusted), the clamp footnote and `No bar means no figure.`. Nobody reading only the report or the HTML page is told what `manual h` or `cocomo h` mean, that cocomo does not feed the saved figures, that cocomo is shown once per intent on the subtotal row, or what `n/a` and `no complexity` mean.

## Handoff Summary
- **Intent-relevant finding**: the report text and HTML page carry no explanation of `manual h`, `adj manual h` or `cocomo h`; the only definitions are in `README.md` (`## Hours saved (estimate)`, `### COCOMO II baseline`, `### Content-adjusted hours`, `### Complexity`) and `SKILL.md`. Output points: the headline (`hoursHeadline`, `src/intents.mjs`), column heads (`reportModel`, `src/intents.mjs`; `combineHours`, `src/actions.mjs`), footnote slot (`model.footnote`, one string, null unless clamped), `notes` of `renderPage` (`src/html.mjs`) and the chart titles in `reportHtml`/`combineHtml`.
- **Risks / follow-up**: SKILL.md tells Kiro to show output unchanged, so added text should live in the tool output. The text report's tests match the header row and subtotal/TOTAL lines with anchored regexes (`hours.test.mjs` around lines 173-179 require no `cocomo h:` line under the table), the headline is compared literally in `html.test.mjs`, and `combine`/`export` output also have exact-shape tests; explanations should preferably be added as new lines/notes (not new columns or edits to the existing lines) and each of the five renderers (`formatWithHours`, `reportText`, `combineHoursText`, `reportHtml`, `combineHtml`) decides separately. Values in explanations should be read from `cocomo.mjs`/`rates.mjs` constants (settings in effect may come from a rates file), since `combine` cannot know the export author's cocomo settings. The `actions.mjs` tail (`collectStageEvidence`, `runArtifacts`, `runAdjust`) was not read in this run.

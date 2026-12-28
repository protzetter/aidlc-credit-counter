## Developer Code Scan Results

Intent: 261225-hours-explanation (bugfix, Minimal, brownfield). Focused scan of `aidlc-stage-credits/` (version 1.13.1, head 3a7e99a5bb4f9849ce6c4c54e228b04e34309940). Read only; no tests or builds were run. Line numbers are approximate (source read this run).

### Scan Coverage
- **Analyzed deeply**:
  - aidlc-stage-credits/src/explain.mjs
  - aidlc-stage-credits/src/rates.mjs
  - aidlc-stage-credits/src/intents.mjs
  - aidlc-stage-credits/src/actions.mjs (report, dashboard, combine, calibrate, export paths and hour labels)
  - aidlc-stage-credits/src/dashboard.mjs
  - aidlc-stage-credits/src/progress.mjs
  - aidlc-stage-credits/src/complexity.mjs
  - aidlc-stage-credits/src/cocomo.mjs (labels, defaults, settings only)
  - aidlc-stage-credits/src/exportfile.mjs (hour labels only)
  - aidlc-stage-credits/src/charts.mjs and src/html.mjs (unit strings only)
  - aidlc-stage-credits/src/cli.mjs (USAGE, version)
  - aidlc-stage-credits/dashboard/src/ (Explanation.jsx, IntentDetail.jsx, Header.jsx, IntentCard.jsx, model.js, App.jsx, IntentList.jsx)
  - aidlc-stage-credits/package.json, aidlc-stage-credits/dashboard/package.json
  - tests that pin hour strings (grep of every test file; assertion lines listed below)
- **Skimmed only**:
  - aidlc-stage-credits/test/fixtures/real-sample/
  - aidlc-stage-credits/dashboard/src/styles.css, main.jsx, ProgressBar.jsx
  - aidlc-stage-credits/src/lib.mjs, project.mjs, adjust.mjs, assistant.mjs, changes.mjs (prior store prose kept)
  - README.md, aidlc-stage-credits/README.md, aidlc-stage-credits/SKILL.md, docs/estimation_user_manual.md (grepped for hour labels only)
  - .github/workflows/ (file names)
- **Left out**:
  - aidlc-stage-credits/dashboard/node_modules/ (dependencies)
  - aidlc-stage-credits/dashboard/dist/ (build output; committed, rebuilt by `npm run build --prefix aidlc-stage-credits/dashboard`)
  - AI-DLC's own install (.kiro/, .github agents/hooks/skills, aidlc/ workspace, .impeccable/, AGENTS.md AI-DLC sections)

### Packages Found
- aidlc-stage-credits — Node ESM CLI package, v1.13.1, no dependencies — JavaScript — reports Kiro credits and estimated hours per AI-DLC stage; seven actions (report, export, combine, dashboard, artifacts, adjust, calibrate) plus help.
- aidlc-stage-credits/dashboard — Vite + React 19 app, v1.13.1 — JavaScript (JSX) — the `dashboard` command's page; `dist/app.js` and `dist/app.css` are committed and inlined into the page by `src/dashboard.mjs`.

### Build System
- **Type**: none for the CLI; Vite for the dashboard app (`npm run build --prefix aidlc-stage-credits/dashboard`, `vite build`).
- **Config Files**: aidlc-stage-credits/package.json (`files` includes dashboard/dist; `test`: `node --test test/*.test.mjs dashboard/test/*.test.mjs`), dashboard/package.json, dashboard/vite.config.js, dashboard/index.html.
- **Build Dependencies**: any change to `dashboard/src/*.jsx` or `model.js` needs a rebuild, and `dist/` is committed so the rebuilt files are part of the change.

### APIs Discovered
- CLI — aidlc-stage-credits/src/cli.mjs — 7 actions; `--rates-file <path>` accepted by report, export, combine, dashboard, adjust, calibrate.
- Rates file JSON — `aidlc/stage-credits-rates.json` or `--rates-file` — `{ "<scope>": {default, stages, levels:{small,large}}, "complexity": {small_max, medium_max}, "assistant", "cocomo": {...} }`.
- Dashboard data JSON — `buildDashboardData` (src/dashboard.mjs), embedded in `<script id="dashboard-data">`; field `explanationHtml` holds the block as an HTML string; per-intent `scope` and `level`; per-stage `manual`, `actual`, `saved`, `adjManual`, `adjSaved`, `cocomo`, `noRate`. It carries NO rate table and NO limits.

### Frameworks & Libraries
- React and react-dom ^19.0.0 — dashboard app.
- vite ^6.0.0, @vitejs/plugin-react ^4.3.4 — dev only.
- Node >= 22, `node:test` — CLI and tests.

### Test Coverage
- **Test Directories**: aidlc-stage-credits/test/ (20 `*.test.mjs` plus `fake-assistant.mjs`, fixtures), aidlc-stage-credits/dashboard/test/model.test.mjs.
- **Test Frameworks**: `node:test`, `node:assert/strict`.
- **Coverage Config**: absent.

### Code Quality Indicators
- **Linting**: none found.
- **CI/CD**: .github/workflows/test.yml, release.yml.
- **Documentation**: README.md, aidlc-stage-credits/README.md, SKILL.md, docs/estimation_user_manual.md; JSDoc on exports.

### Technical Debt Signals
- Hour labels are literal strings repeated in several renderers (explain.mjs, intents.mjs `reportModel`, actions.mjs `runCombine`/`runCalibrate`, dashboard JSX) and pinned by tests; there is no shared label constant.
- The hours table (rates) never reaches the explanation model: `explainModel` receives only `hoursSource {kind, builtInHours}`, so the block cannot print the table today.
- `dist/` is committed build output; a stale `dist` would keep the old labels in `dashboard` pages.

---

### FOCUS 1. How the block is produced

`runReport` and `runDashboard` call `collectReportRun` (actions.mjs ~159-208); `runCombine` builds its own model (~734-743). Flow:

1. `collectReportRun` calls `loadRates({projectDir: root, ratesFile})` (~179), then `levelOfIntent` per intent (~192), `computeHours`, `adjustHours`.
2. `explainModel({kind:'report', hoursSource:{kind: loaded.kind, builtInHours: loaded.builtInHours}, limits: loaded.limits, cocomo: loaded.cocomo, adjustments: adjusted.state, rows})` (~200-207). Rows come from `reportExplainRow` (~83-100): `{intent, level, stagePoints, idPoints, lines, cocomo, factor, noRate}`. Neither the scope nor the rates map is in the row or the model.
3. `runReport`: stdout = `headline \n summary \n formatIntentsReport(...) \n explainText(explanation)` (~253); with `--html`, `explainHtml(explanation)` is passed to `reportHtml` as `explanation` (~260) and appended after the per-intent sections (intents.mjs ~382, with a nav link "How the hours are worked out" at ~399).
4. `runDashboard` embeds `explainHtml(explanation)` as `explanationHtml` (~232); the app shows it in `Explanation.jsx` through `dangerouslySetInnerHTML`.
5. `runCombine` (kind `combine`): no limits, no cocomo; rows `{intent, person, scope, level, cocomo}`; `explanation` is null when no export has hours (~735); the block is appended to stdout (~754) and the page (~771).
6. `runExport` does not print the block.

`explain.mjs` (255 lines, pure): `EXPLAIN_TITLE` = 'How the hours are worked out' (line ~12); `explainModel`; private `definitions(model)` (~40-72), `hoursTableItem` (~77-86, "Hours table: ..." sentence naming only the source), `settings(model)` (~134-153, "Complexity limits: small up to N points, medium up to M, large above." and COCOMO lines), `reportRowText`, `combineRowText`, `wrapItem` (width 100), `explainText` (title, definitions, "Settings in effect:", "Inputs per intent (IDs are requirement IDs):"), `explainHtml` (h2, h3 "Definitions", h3 "Settings in effect", h3 inputs title, `renderTable` with caption "Inputs per intent" / "Inputs per intent and person").

### FOCUS 2. Data the rate table needs (what exists today)

`loadRates({projectDir, ratesFile})` in rates.mjs (~200-225) returns `{rates, source, limits, cocomo, kind, builtInHours, assistant?}` or `{error}`:
- `rates`: map `{ "<scope>": { default:number, stages:{<stage>:hours}, levels:{small:{default, stages}, large:{default, stages}} } }`. Built-in (`BUILT_IN_RATES`, from `TABLE` rows, 33 stages in `STAGES`) has the scopes `express`, `poc`, `refactor`, `default`; `small` is half and `large` double of the scope's medium hours (`scaled`). `medium` is the scope's own `default` and `stages`. A project or flag file replaces the built-ins whole (layers replace, never merge); a file holding only `cocomo`, `assistant` or `complexity` keeps the built-ins (`builtInHours: true`).
- `kind`: `'built-in'` | `'project'` | `'flag'`; `source`: `'built-in'`, `PROJECT_RATES_FILE` (`aidlc/stage-credits-rates.json`) or the `--rates-file` text.
- `limits`: `{small_max, medium_max}` (default 20 and 45 from `DEFAULT_LIMITS`; file key `complexity`).
- `cocomo`: always present (file block or `DEFAULT_COCOMO`): `a` 2.94, `hoursPerPersonMonth` 152, `scale`, `multipliers`, `factor`/`factors` (per scope), `lines` (`gross`|`net`), `calibration` flag.
- `resolveHours(rates, scope, stage, level)` fallback chain: level `stages[stage]` -> level `default` -> scope `stages[stage]` -> scope `default` -> `default` scope `stages[stage]` -> `default` scope `default` -> 0 with `noRate: true`. Small/medium/large selection: `level` null or `medium` uses the medium chain.
- Stage order for a table: `STAGES` (exported from rates.mjs). Project rates file in this workspace: `aidlc/stage-credits-rates.json` holds `express`, `poc`, `refactor`, `default` (all 33 stages, medium only), a `cocomo` block with `factors` for express (0.2444175687) and refactor (0.1535255802); it is modified in the working tree (not part of this scan's source set).
- Scope and level of each intent: scope from `readIntentScopes(root, space)` (intents.json `scope`, missing = `default`); level from `levelOfIntent(...)` (`levels` Map in `collectReportRun`; null = "no complexity"). Both end up in `hours.rows[i].scope/level`, in `data.intents[].scope/level` for the dashboard, but NOT in the report explain rows (only `level`). To show "the table in effect for each intent" the explain model must be given `loaded.rates` (and `loaded.source`) plus the intent's scope, and a combine run has `loaded.rates` too (`runCombine` has `loaded`).
- How to change it (documented in README.md "Rate table (calibrate it to your own team)" ~line 144 and aidlc-stage-credits/README.md ~line 82): edit `aidlc/stage-credits-rates.json` or pass `--rates-file <path>`; `calibrate --yes` writes only `cocomo.factors`. Validation messages: `parseRates`/`parseTable`/`parseLimits` ("Rates file <label>: ...").

### FOCUS 3. Inventory of "h" as a unit or column label (source)

Exact strings; "~line" is approximate.

explain.mjs
- ~42 'manual h: the hours the stage would take done by hand, from the hours table ...'
- ~47 "actual h: the elapsed time ...; saved h = manual h minus actual h; an estimate that may be negative."
- ~49-50 `adj manual h: manual h times the stage's multiplier ...; adj saved h = adj manual h minus actual h.`
- ~51-54 'cocomo h: a COCOMO II estimate ...' (formula text "hours = PM x hours per person-month")
- ~55 'cocomo h is a reference only, not part of saved h, adj saved h or the headline; it is rough below ...'
- ~60 " cocomo h is multiplied by the scope's calibration factor (see the settings below)."
- ~65-69 combine: "... cocomo h and the multipliers are taken from the exports ..."; 'The exported cocomo h figures may be calibrated differently per person ...'
- ~147-148 'cocomo h and the multipliers: as computed by the export authors; ' + 'adj manual h ignores them (--no-llm-adjust, every multiplier is 1).'
- ~162 `${h2(r.cocomo)} h` in the "cocomo: 12.50 h" row text, and `lines/h` in `(factor 0.244, 41.0 lines/h)`
- ~168 `combineRowText`: `..., cocomo h ${...}`
- ~221 report table head: 'cocomo h', 'lines/h' (calibrated only); ~240 combine table head: 'cocomo h'

intents.mjs
- ~161 headline: `Estimated hours saved: ${..} h (manual ${..} h minus actual ${..} h; an estimate).` and ` Adjusted: ${..} h saved (manual ${..} h).`
- ~243 `head = ['credits', 'manual h', 'actual h', 'saved h', 'adj manual h', 'cocomo h', 'adj saved h']` (text table and HTML table heads; the text table is width-fitted to the head text)
- ~315 note 'cocomo h is a reference figure, shown in grey. Select a column heading to sort by it.'
- ~323-324 `fig(savedCell, 'h', 'Estimated hours saved')`, `fig(adjSavedCell, 'h', 'Adjusted hours saved')` (unit shown in `<small>`)
- ~347-350 chart series labels 'actual h', 'manual h', 'adj manual h', 'cocomo h' with `unit: 'h'` (~352); ~360-361 'saved h', 'adj saved h' with `unit: 'h'` (~363). Chart `unit` becomes the value suffix in bars and `<title>` hover (charts.mjs ~111 `const u = unit ? ' ' + unit : ''`).

actions.mjs
- ~318 calibrate table head `['scope', 'intents', 'lines', 'manual h', 'cocomo h', 'factor', 'lines/h']`; ~322 title 'Calibration of cocomo h to manual h (lines counted ...):'
- ~505 combine head `['intent', 'person', 'scope', 'complexity', 'manual h', 'actual h', 'saved h', 'adj manual h', 'cocomo h', 'adj saved h']`; combine headline uses `hoursHeadline` (same strings as above)
- ~597-613 combine chart labels 'actual h', 'manual h', 'adj manual h', 'cocomo h', 'saved h', 'adj saved h', `unit: 'h'`; ~630-631 'elapsed h', `unit: 'h'`
- ~1056 changelog-like text 'report now shows the adjusted figures (adj manual h, adj saved h); they are an estimate.'
- ~Report text of `runExport` (`reportText`, ~140-150) uses words ("Hours (estimate): manual ..., actual ..., saved ..."), no "h" label except through `hoursHeadline`.

charts.mjs
- ~227 timeline hover `..., ${hours.toFixed(2)} h`; ~244 note 'Hover a bar for its start, end and hours.' (already words)

exportfile.mjs: `elapsed_hours`, `cocomo_hours` are field and CSV column names (a file format, not a display label; do not rename).

cocomo.mjs: no display label (`hoursPerPersonMonth` is a setting name; README documents `hours_per_person_month`).

dashboard.mjs: no hour-unit string; `explanationHtml` is the explain HTML (inherits the explain.mjs strings).

Dashboard app (needs rebuild of dist)
- Header.jsx ~44 `unit="h"`; ~46 note `` `${fmtHours(t.adjSaved)} h adjusted` `` / `` `about ${fmtHours(t.manual)} h by hand, ${fmtHours(t.actual)} h actual` ``
- IntentDetail.jsx ~22 `title=... ${fmt2(b.hours)} h`, ~25 `{fmt2(r.hours)} h`; ~101-106 tile rows `['Actual', ..., 'h']`, `['Manual estimate', .., 'h']`, `['Estimated hours saved', .., 'h']`, `['Adjusted manual estimate', .., 'h']`, `['Estimated adjusted hours saved', .., 'h']`, `['COCOMO benchmark', .., 'h']`; ~122 sentence 'Actual h is the time the stage ran. Manual h is ... Est. saved h is manual h minus actual h. Adj. manual h is ... COCOMO h is ...' (data-testid `stage-definitions`); ~140-144 table heads 'Actual h', 'Manual h', 'Est. saved h', 'Adj. manual h', 'COCOMO h'; ~127 button text 'How the hours are worked out' (data-testid `explain-link`)
- Explanation.jsx ~9 summary 'How the hours are worked out' (data-testid `explanation-toggle`); ~14 `For all intents together it gives about ${fmtHours(cocomo)} h.`; the body is the server-made HTML.
- model.js ~189 `savedFigure` text `` `${fmtHours(intent.saved)} h` ``; ~194 `byHandLine` `` `vs about ${fmtAbout(intent.manual)} h by hand` ``; comment ~26 "about N h". IntentCard.jsx shows these through `savedFigure`/`byHandLine` (no literal "h").
- App.jsx ~94 announcement 'The explanation of how the hours are worked out is open.'; IntentList.jsx ~4 LEGEND uses the word "Hours" already.

### FOCUS 4. Tests that pin those strings (all under aidlc-stage-credits/)

- test/explain.test.mjs: ~42 `/manual h: the hours the stage would take done by hand/`; ~47 `/actual h: the elapsed time/`; ~48 `/saved h = manual h minus actual h; an estimate that may be negative/`; ~49 `/adj manual h: manual h times the stage's multiplier .*--no-llm-adjust.*0\.25 to 4\.0; the \* marks a limited one/s`; ~50 `/adj saved h = adj manual h minus actual h/`; ~53 `/reference only, not part of saved h, adj saved h or the headline.*rough below about 2,000 lines/s`; ~60 `/cocomo h and the multipliers are taken from the exports as their authors computed them/`; ~112 and ~114 `/^- a: 26 points = 6 stages \+ 20 IDs, medium; lines: 1200; cocomo: 1234\.57 h; 2 stages without a rate$/m` (and the `c` row, `50.00 h`); ~127-128 and ~353-354 `/^- i-1 \/ ana: scope poc, small, cocomo h 12\.50$/m`, `... cocomo h n\/a$/m`; ~141 `/<ul>[\s\S]*<li>manual h:/`; also TITLE const ~15, ~69-74 and ~248/~276 "Hours table: ..." sentences, ~84 "Complexity limits: small up to 20 points, medium up to 45, large above.", ~93 `/COCOMO: A|Complexity limits/` (absent in combine), ~126 'Inputs per intent and person:', ~136 and ~143 `<caption>Inputs per intent...`, ~243/~375/~407/~411/~414/~415 negative checks on "How the hours" / "Settings in effect" / "worked out" (export, csv, not-available run).
- test/actions.test.mjs: ~462 and ~538 and ~993 `/adj manual h +cocomo h +adj saved h/`; ~542 `/Adjusted: 28\.00 h saved \(manual 30\.00 h\)/`; ~848-1021 many `doesNotMatch(r.stdout, /^\s*(\S+: )?cocomo h:/m)` (the pattern `cocomo h:` as a line start, a guard that no old line returns; a rename must keep it meaningful); ~861 and ~1031 split on '\n\nHow the hours are worked out:'; ~1036 and ~1072 whole-output equality with `Estimated hours saved: 11.83 h (manual 12.00 h minus actual 0.17 h; an estimate). ...` and the heads `'intent               stage              credits  manual h  actual h  saved h  adj manual h  cocomo h  adj saved h'` and `'intent  person      scope  complexity     manual h  actual h  saved h  adj manual h  cocomo h  adj saved h'` (column widths depend on the head text).
- test/hours.test.mjs: ~175 `/^intent +stage +credits +manual h +actual h +saved h +adj manual h +cocomo h +adj saved h$/m`; ~179 and ~495 the `cocomo h:` guard; ~196, ~222, ~225, ~269, ~292, ~320-321, ~396, ~403 on the headline (`^Estimated hours saved: 3\.00 h \(manual 4\.00 h minus actual 1\.00 h`, `saved: 9\.00 h`, `manual 8\.00 h`); ~404 splits on the block title.
- test/cli.test.mjs ~125 `/adj manual h/`.
- test/charts.test.mjs: ~27-30 series labels 'actual h', 'cocomo h' with `unit: 'h'`; ~41 `/<title>one, cocomo h: 20\.00 h<\/title>/`; ~42; ~48 'saved h'; ~92 `/UTC, 1\.00 h<\/title>/`; ~164-165.
- test/html.test.mjs: ~75 `/UTC, 0\.17 h<\/title>/`; ~209 `'<title>i&lt;1&gt; / ana ..., cocomo h: 12.50 h</title>'`; ~210 `/<title>i&lt;1&gt; \/ bob, cocomo h/`; ~212 `'<title>alpha: 2.00 h</title>'`; ~69 and ~204 chart titles (words, e.g. 'Hours per intent: actual and the three manual estimates').
- test/calibrate.test.mjs: ~52, ~86, ~98, ~109, ~198 mention `manual h`/`cocomo h` in comments and test names only (check the code of the helpers that read subtotal rows by column position).
- dashboard/test/model.test.mjs: ~124-127 `byHandLine({manual: 122.8}) === 'vs about 123 h by hand'`, `savedFigure({saved: 1613.61})` deepEqual `{text: '1,613.6 h', note: '', estimated: true}`.
- test/dashboard.test.mjs and test/dashboard-command.test.mjs: not found to pin hour units (they check data shape and `explanationHtml`); re-check at change time.

### FOCUS 5. Docs that mention the labels

- README.md ~96 (explanation block sentence naming `manual h`, `adj manual h`, `cocomo h`), ~114 (dashboard detail), ~133 (`adj manual h / adj saved h`), ~146 (section "Rate table (calibrate it to your own team)": `manual h` and the built-in table by stage and scope), ~207-213 (`cocomo h`, calibration).
- aidlc-stage-credits/README.md ~32, ~45, ~77, ~82 (rates file layering), ~91-99 (section "How the hours are worked out (explanation block) (since 1.10.0)"), ~103-108, ~125-151 (calibrating), ~187-191.
- aidlc-stage-credits/SKILL.md ~24-29.
- docs/estimation_user_manual.md ~3, ~15-22 (glossary table of the six labels), ~32-44 (Mermaid with the labels), ~53-121, ~193, ~217-241, ~245-254, ~261, ~275-284.
- Not found elsewhere: .github workflows contain no labels.

---

## Handoff Summary
- **Intent-relevant finding**: The block is built by `explainModel`/`explainText`/`explainHtml` in aidlc-stage-credits/src/explain.mjs from a model that carries only `hoursSource {kind, builtInHours}`, `limits`, `cocomo`, `adjustments` and per-intent `rows` (actions.mjs `collectReportRun` ~200-207; `runCombine` ~738-743). The rate table (`loaded.rates`, per scope and level, `STAGES` order), `loaded.source`, and each intent's scope are available in those callers but are not passed on, so the table and "how to change it" need new model input plus new text/HTML. "h" is spelled out as a literal in explain.mjs, intents.mjs `reportModel` head (~243) and `hoursHeadline` (~161), actions.mjs combine/calibrate heads (~318, ~505) and chart labels (~597-631), charts.mjs ~227, and the dashboard JSX/model.js; strings are pinned by about ten test files (listed above), and the dashboard needs `npm run build --prefix aidlc-stage-credits/dashboard` because `dist/` is committed.
- **Risks / follow-up**:
  - Text table column widths come from the head text (`formatWithHours`, `combineHoursText`), so longer headings (e.g. "manual hours") change layout and break the whole-output equality tests (actions.test.mjs ~1036-1038, ~1072-1073; hours.test.mjs ~175).
  - `elapsed_hours` / `cocomo_hours` are file-format field names (exportfile.mjs, CSV columns); do not rename them.
  - `doesNotMatch(/^\s*(\S+: )?cocomo h:/m)` guards in actions.test.mjs and hours.test.mjs assert no standalone `cocomo h:` line; if the label becomes "cocomo hours" the guards must be updated to keep meaning.
  - Rates file replacement semantics (layers replace, never merge; a file lacking a scope falls back to the `default` scope, then 0 with `noRate`) must be stated correctly in "how to change it".
  - The combine run uses the rates in effect on the machine running `combine`, not those of the export's author; a rate table printed there must say so. The explanation is omitted when no export has hours.
  - The dashboard page embeds the block as HTML (`explanationHtml`) rendered with `dangerouslySetInnerHTML`; all new text must go through `escapeHtml` (the explain list/table helpers already do).
  - Docs to update with the same words: README.md, aidlc-stage-credits/README.md, SKILL.md, docs/estimation_user_manual.md (version text 1.13.1).

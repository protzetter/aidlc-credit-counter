## Developer Code Scan Results

Focused scan for intent `react-dashboard` (express, Minimal). Read only; nothing run.

### Scan Coverage
- **Analyzed deeply**:
  - aidlc-stage-credits/bin/aidlc-stage-credits.mjs
  - aidlc-stage-credits/src/cli.mjs
  - aidlc-stage-credits/src/actions.mjs
  - aidlc-stage-credits/src/project.mjs
  - aidlc-stage-credits/src/lib.mjs
  - aidlc-stage-credits/src/intents.mjs
  - aidlc-stage-credits/src/exportfile.mjs
  - aidlc-stage-credits/src/html.mjs
  - aidlc-stage-credits/package.json
- **Skimmed only** (grep of exports and signatures, or file names only):
  - aidlc-stage-credits/src/cocomo.mjs, changes.mjs, rates.mjs (first 60 lines), explain.mjs, charts.mjs, complexity.mjs, adjust.mjs, assistant.mjs
  - aidlc-stage-credits/test/ (file names; 17 test files plus fake-assistant.mjs and fixtures/)
  - aidlc-stage-credits/README.md, SKILL.md (not opened this run)
- **Left out**: AI-DLC's own install (.kiro/, .github/ agents, hooks and skills, aidlc/ workspace, .impeccable/, AGENTS.md AI-DLC sections); no node_modules or build output exists in the package.

### Packages Found
- aidlc-stage-credits — Node ESM CLI package (`private`, version 1.11.0) — JavaScript — reports Kiro credits and estimated hours per AI-DLC intent and stage.

### Build System
- **Type**: none (plain ESM run by Node >= 22; no bundler, no frontend toolchain)
- **Config Files**: aidlc-stage-credits/package.json (`bin`, `engines.node >=22`, `files`, `scripts.test = node --test test/*.test.mjs`)
- **Build Dependencies**: none; no `dependencies` or `devDependencies`

### APIs Discovered
- CLI — bin/aidlc-stage-credits.mjs via `cli.main(argv, {cwd, sessionsRoot})` — 6 actions: `report` (default), `export`, `combine`, `artifacts`, `adjust`, `calibrate` (new since the stored scan, 1.11.0).
- Programmatic — `actions.mjs` `runReport`, `runExport`, `runCombine`, `runArtifacts`, `runAdjust`, `runCalibrate`, each returning `{stdout, stderr, exitCode}`. No function returns the report as an object; `report` builds its data inside `runReport` (actions.mjs ~line 170) and only passes it to text and HTML renderers.
- Export file — JSON or CSV, format version 5 (`exportfile.mjs`), see Handoff Summary for the shape.
- HTML — `report --html <file>` and `combine --html <file>` write one self-contained page (`intents.mjs` `reportHtml`, actions.mjs `combineHtml`, `html.mjs` `renderPage`). No server, no HTTP endpoint.

### Frameworks & Libraries
- none (Node built-ins only: node:fs, node:os, node:path, node:child_process; node:test in tests). The HTML page uses inline CSS, inline SVG and inline scripts (`CHART_SCRIPT`, `SORT_SCRIPT`), no outside resource.

### Test Coverage
- **Test Directories**: aidlc-stage-credits/test/ (17 `*.test.mjs` incl. new `calibrate.test.mjs`, helper `fake-assistant.mjs`, `fixtures/`)
- **Test Frameworks**: node:test, node:assert/strict
- **Coverage Config**: absent

### Code Quality Indicators
- **Linting**: none found
- **CI/CD**: not read this run (prior store records `.github/workflows/test.yml` and `release.yml`)
- **Documentation**: README.md and SKILL.md present (not read this run); JSDoc on most exports.

### Technical Debt Signals
- No TODO, FIXME, HACK or eslint-disable markers in src, bin or test (grep).
- `actions.mjs` is large (about 960 lines) and mixes five or six actions plus renderers; `cli.mjs` repeats an option loop per action.
- Report data is not exposed as an object. A UI must either parse stdout, parse an export, or call `reportModel`, `computeHours` and `attributeIntents` itself (all pure and exported).
- Empty `catch {}` blocks skip unreadable session, audit and git data silently.

## Handoff Summary
- **Intent-relevant finding**: Where a dashboard reads data.
  - **Report computation** (`actions.mjs` `runReport`): `findProjectRoot` (nearest folder holding `aidlc/`), `readActiveSpace`, `listIntents` (intents.json `dirName`, else folders), `readIntentAudits` (all `audit/*.md` joined), `findSessions` and `readCreditRecords` (`~/.kiro/sessions/<ws>/<session>/session.json` plus `messages.jsonl` `usage_summary`), `attributeIntents(audits, records)` (credits per intent and stage by window), `levelOfIntent` (complexity small/medium/large from stage count plus `traceability.json` `ids` length), `stageSizes` (lines written per stage), `computeHours` (rows `{intent, scope, level, stage, manual, actual, saved, noRate, cocomo}`), `adjustHours` (adds `multiplier, clamped, adjManual, adjSaved`). `reportModel(totals, hours)` in intents.mjs returns `{head, body, footnote, data}`, where `data = {intents:[{intent, label, credits, manual, actual, saved, adjManual, cocomo, adjSaved, stages:[{stage,credits}]}], outside, outsideRow, totalRow}`. That `data.intents` array is the cleanest per-intent source for a UI.
  - **Export format v5** (`exportfile.mjs`): one intent, one person per file. JSON: `{format_version:5, tool_version, person, intent, scope, complexity ('' | small | medium | large), exported_at, stages:[{stage, credits, elapsed_hours, multiplier, cocomo_hours|null}], outside}`. CSV: 13 columns `format_version,tool_version,person,intent,scope,complexity,exported_at,kind,stage,credits,elapsed_hours,multiplier,cocomo_hours`; rows with `kind` = `stage`, plus one `outside` row. Only the ACTIVE intent is exported; v1 to v4 are still read, v6+ refused (`parseExport`, `exportProblem`). An export has no manual hours, lines or timestamps per stage.
  - **HTML generator**: `report --html` is `reportHtml(model, {headline, summary, windows, explanation})` (intents.mjs ~line 260). It already has a summary table, KPI figures (`.figures`), bar charts (`barChart`), per-intent `details` with credits per stage and a `timelineChart`, using Okabe-Ito colours (`charts.mjs` `PALETTE`, `SERIES_COLOURS`). Page is static, deterministic, no date, written via temp file then rename or hard link (`writeHtmlFile`, refuses an existing file without `--force`).
  - **CLI entry**: `bin/aidlc-stage-credits.mjs` calls `main(argv, {cwd, sessionsRoot: ~/.kiro/sessions})` and is the only place that prints. A React app has no HTTP or JSON-stdout surface to call today.
  - **Progress per intent**: no progress figure exists in the tool. The raw material is `parseStageWindows(auditText, now?)` in lib.mjs (audit blocks `**Timestamp**`, `**Event**` = `STAGE_STARTED|STAGE_COMPLETED|STAGE_SKIPPED`, `**Stage**`; returns `{stage, start, end}` in epoch ms; a window with no completion stays open to the audit's last time or `now`, so an open window means "in progress"). `stageElapsedHours(windows)` sums hours per stage. The full stage list and manual hours per scope live in `rates.mjs` `STAGES` / `TABLE` (33 stages); the stages a scope actually runs are NOT in this tool (they are in AI-DLC's compiled stage graph, which is out of scope). `audit/` may hold several shards per intent (`readAudit` joins every `.md`).
- **Risks / follow-up**:
  - The stored codekb (verdict STALE) described version 1.10.0; this scan found 1.11.0 with new `runCalibrate` / `calibrate` action, `cocomo.factors`, `cocomo.factor`, `cocomo.lines` (`gross` | `net`, `stageCodeLinesNet`), `factorFor`, and `explainModel` gaining `calibrated`. The component inventory needs these added; `cocomo.mjs`, `changes.mjs` and `explain.mjs` were only skimmed.
  - Data lives on the person's machine: `~/.kiro/sessions` (undocumented Kiro format) and the project's `aidlc/` tree. A browser-only React page cannot read them; it needs the CLI, a small local server, or a generated JSON file.
  - `export` v5 carries one intent for the active intent only and no stage windows; it cannot give "progress per intent" on its own.
  - Expected stage completion per intent depends on the scope's stage set, which this tool does not know.
  - New code should add no runtime dependency to `aidlc-stage-credits` (tests assert no dependencies and no network); a React app belongs in a separate package.

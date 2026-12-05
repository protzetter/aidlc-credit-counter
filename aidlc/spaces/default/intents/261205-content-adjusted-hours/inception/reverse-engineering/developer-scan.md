## Developer Code Scan Results

Focused scan of `aidlc-stage-credits/`, depth Minimal, existing store STALE (built by intent `complexity-estimate`). Nothing was run: no tests, builds or programs.

### Scan Coverage
- **Analyzed deeply**:
  - aidlc-stage-credits/src/ (actions, cli, complexity, exportfile, intents, lib, project, rates; all 8 files read in full)
  - aidlc-stage-credits/test/ (complexity.test.mjs read in full; the other test files covered by test names and case counts; fixtures listed)
  - aidlc-stage-credits/bin/ (aidlc-stage-credits.mjs read in full)
  - aidlc-stage-credits/package.json
  - aidlc-stage-credits/README.md
  - aidlc-stage-credits/SKILL.md
- **Skimmed only**:
  - aidlc-stage-credits/test/fixtures/real-sample/ (listed, not opened)
  - .github/workflows/ (known from the prior store, not reopened)
  - aidlc/spaces/default/intents/intents.json (shape known from `project.mjs` readers)
- **Left out**: none needed (no build output, dependency folders or caches exist under `aidlc-stage-credits/`; no `node_modules`). AI-DLC's own install and the `aidlc/` workspace were not scanned.

### Packages Found
- aidlc-stage-credits — npm package, private, version 1.4.0 (was 1.3.0 in the prior store) — JavaScript ES modules — CLI `aidlc-stage-credits` (actions `report`, `export`, `combine`) plus a Kiro skill file.
- Source modules: `lib` (pure parsing, one-intent attribution), `intents` (all-intents attribution, hours, table), `rates` (rates table, file, fallback), `complexity` (NEW since the prior store: points and level), `project` (read-only data access), `exportfile` (export v3), `actions` (the three actions), `cli` (arguments), `bin` (print and exit).

### Build System
- **Type**: npm, no build step
- **Config Files**: aidlc-stage-credits/package.json (`"type": "module"`, `bin`, `engines.node >=22`, `scripts.test = node --test`, `files`: bin, src, SKILL.md, README.md)
- **Build Dependencies**: none (no `dependencies` or `devDependencies`, no lockfile)

### APIs Discovered
- CLI — bin/aidlc-stage-credits.mjs → `main(argv, env)` in src/cli.mjs — 3 actions (`report` default, `export`, `combine`) plus `--help`; options `--intent` (repeatable, `=` form), `--person`, `--force`, `--rates-file` (all three actions; `ratesOption` helper). Unknown option or action returns `USAGE` with exit 1. There is NO flag to switch complexity off.
- Action functions — src/actions.mjs — `runReport`, `runExport`, `runCombine`; each returns `{stdout, stderr, exitCode}`; only `runExport` writes a file.
- Export file format v3 — JSON or CSV (11 columns); v1 and v2 still read; version above 3 refused.
- Rates file JSON — `{scope:{default, stages, levels:{small|large:{default, stages}}}, complexity:{small_max, medium_max}}`; unknown fields refused.
- Kiro skill — SKILL.md.

### Frameworks & Libraries
- Node.js >= 22 built-ins only (`node:fs`, `node:os`, `node:path`, `node:url`) — runtime
- `node:test`, `node:assert/strict`, `node:child_process` — tests

### Test Coverage
- **Test Directories**: aidlc-stage-credits/test/ (+ test/fixtures/real-sample/)
- **Test Frameworks**: `node:test` (79 cases: actions 19, hours 18, project 9, exportfile 8, intents 7, cli 6, credits 6, complexity 3, figures 3; counted with `grep -c "^test("`)
- **Coverage Config**: absent

### Code Quality Indicators
- **Linting**: none found
- **CI/CD**: .github/workflows/test.yml and release.yml (not reopened)
- **Documentation**: README.md and SKILL.md current for 1.4.0 (complexity, levels, export v3); JSDoc on exports; JSDoc of `computeHours` and `runReport` not updated for the new `complexity` / `ratesFile` parameters; README "Tests"/"Known limits" still say the figure check is unconfirmed.

### Technical Debt Signals
- `computeHours(audits, scopes, rates, complexity)` in src/intents.mjs: the fourth parameter is undocumented in its JSDoc. Level comes from a Map or object keyed by intent name.
- `levelOfIntent` in src/actions.mjs is the only place complexity is computed; it reads only `inception/requirements-analysis/traceability.json` (`readRequirementIdCount`, src/project.mjs) and the audit windows. No other stage artifact is read anywhere.
- `FORMAT_VERSION` 3 and CSV columns move together in src/exportfile.mjs (`CSV_COLUMNS_V1/V2/CSV_COLUMNS`, `csvToExport`, `exportProblem`, `parseExport`); a new exported field means v4.
- `collectRun` (export) credits use `now` for open windows; `report` and all hours use the no-`now` windows.
- Bare `catch {}` skips unreadable files and lines silently (project.mjs, lib.mjs).
- Audit parsing assumes Timestamp / Event / Stage on consecutive lines (lib.mjs `parseStageWindows` regex).
- Built-in rates table is hard-coded in rates.mjs (`TABLE`, `SCOPE_DEFAULTS`); small and large are derived by `scaled()` (x0.5, x2).
- Duplicated window-matching loops in `lib.attribute` and `intents.attributeIntents`; per-formatter `line()` helpers.

## Handoff Summary
- **Intent-relevant finding**: manual hours are decided in exactly one function, `resolveHours(rates, scope, stage, level)` (src/rates.mjs), called from `computeHours` (src/intents.mjs, per intent and stage from `stageElapsedHours(parseStageWindows(text))`) and from `combineHours` (src/actions.mjs, per export stage). The level comes from `levelOfIntent` (actions.mjs) = `levelFor(complexityPoints(windows, idCount), loaded.limits)` (src/complexity.mjs), where `idCount` is `readRequirementIdCount` (traceability.json `ids` length) and null means "no complexity" (medium figures; counted in `total.noComplexityCount` and named in `hoursHeadline`). Per-stage windows `{stage,start,end}` exist (parseStageWindows) but the per-stage artifact is never read, so an LLM adjustment needs a new reader in project.mjs (like `readRequirementIdCount`), a new pure step between `resolveHours` and the `manual` figure in `computeHours` rows (`{intent,scope,level,stage,manual,actual,saved,noRate}`), and a place in `formatWithHours`, which is pinned by exact-line tests (hours.test.mjs, intents.test.mjs).
- **Risks / follow-up**: (1) NFR5 hours-only exports: `buildExport`/`parseExport` keep only allowed fields; any adjusted figure stored in an export needs v4 and the `COMPLEXITY_VALUES`-style validation, and `combine` recomputes manual hours from rates, so an LLM result that is not recomputable must travel in the export. (2) Output text is pinned by tests and SKILL.md ("show the output as is"): headline wording, columns `credits | manual h | actual h | saved h`, `subtotal`, `TOTAL`, `no rate`, `(level)` label. (3) CLI: a new `--no-llm-adjust` style flag must be added to all three branches of `main` (or parsed like `ratesOption`) and to `USAGE` (tests match it); `cli.test.mjs` asserts the package version equals package.json. (4) No dependency may be added (README/package.json say no dependencies); a pluggable provider means an injected function in `env`/action options, with the default being "no adjustment" so tests stay offline. (5) The actions are synchronous and return `{stdout, stderr, exitCode}`; an LLM call is async, so it either needs an async provider path in `cli.main` and `bin`, or a pre-computed file input.

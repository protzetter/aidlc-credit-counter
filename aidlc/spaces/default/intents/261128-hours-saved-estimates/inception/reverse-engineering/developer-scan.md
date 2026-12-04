## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - aidlc-stage-credits/src/ (lib.mjs, intents.mjs, project.mjs, exportfile.mjs, actions.mjs, cli.mjs; every line read)
  - aidlc-stage-credits/test/ (actions, cli, credits, exportfile, figures, intents, project tests; every line read)
- **Skimmed only**:
  - aidlc-stage-credits/package.json, README.md, SKILL.md
  - aidlc/spaces/default/intents/intents.json (scope field per intent)
  - aidlc-stage-credits/test/fixtures/real-sample/ (named by figures.test.mjs; JSON files not opened)
  - aidlc-stage-credits/bin/ and .github/workflows/ (not opened this run; prior store knowledge kept)
- **Left out**: no build output or node_modules exist; AI-DLC's own install and workspace were not scanned.

### Packages Found
- aidlc-stage-credits — Node ESM package (private, v1.2.0) — JavaScript — per-stage Kiro credit report, export, combine.

### Build System
- **Type**: none (plain Node ESM; `npm test` = `node --test`)
- **Config Files**: aidlc-stage-credits/package.json
- **Build Dependencies**: none

### APIs Discovered
- CLI — src/cli.mjs `main(argv, env)` — actions `report` (default; repeatable `--intent <name>` / `--intent=<name>`), `export <file.json|file.csv> [--person] [--force]`, `combine <file>...`, `--help`. No `--rates-file` today.
- Library — src/actions.mjs — `runReport`, `runExport`, `runCombine`, each returns `{stdout, stderr, exitCode}`.
- Export file — src/exportfile.mjs — `FORMAT_VERSION = 1`; JSON fields `format_version, tool_version, person, intent, exported_at, stages[{stage,credits}], outside`; CSV `CSV_COLUMNS` has 8 columns `format_version,tool_version,person,intent,exported_at,kind,stage,credits`.
- Internal — lib.mjs (parse windows and records, `attribute`, `formatReport`), intents.mjs (`attributeIntents`, `formatIntentsReport`, `OUTSIDE_ANY`), project.mjs (root, space, intents, audit, sessions).

### Frameworks & Libraries
- Node built-ins only (node:fs, node:os, node:path; tests also node:test, node:assert/strict, node:child_process, node:url) — Node >= 22 — no third-party packages.

### Test Coverage
- **Test Directories**: aidlc-stage-credits/test/ (fixtures in test/fixtures/real-sample/)
- **Test Frameworks**: node:test, 56 cases counted: actions 19, project 9, intents 7, cli 6, credits 6, exportfile 6, figures 3.
- **Coverage Config**: absent

### Code Quality Indicators
- **Linting**: none found
- **CI/CD**: .github/workflows/test.yml and release.yml exist (not opened this run)
- **Documentation**: README.md and SKILL.md current with the all-intents report; JSDoc on exports; BR/FR tags in comments and test names.

### Technical Debt Signals
- Two attribution paths: `report` uses `attributeIntents` (all intents, cross-intent window competition, open windows end at the audit's last time); `export` uses `collectRun` -> `attribute` for the single ACTIVE intent with `now`. Same stage can show different credits in the two (src/actions.mjs `collectRun`, `runReport`).
- `listIntents` keeps only `dirName` from intents.json and drops `scope` (src/project.mjs `listIntents`); nothing in src reads a scope, and the export carries no scope.
- Many tests hard-code one format version and layout: exportfile.test uses `format_version: 2` as the "newer than this tool" case (BR4.2); cli.test asserts `pkg.version === '1.2.0'`; intents.test FR2.4 asserts exact column widths and slices (`l.slice(0, 6)`, `8, 25`, `27`) of the table; actions.test BR4.6 parses combine rows as three columns; exportfile.test BR3.4 asserts exact key order and exact CSV rows.
- Silent bare `catch {}` skips of unreadable files and lines (project.mjs, lib.mjs).
- Audit parsing assumes Timestamp/Event/Stage on consecutive lines (lib.mjs `parseStageWindows`).

## Handoff Summary
- **Intent-relevant finding**: The export schema is fixed in src/exportfile.mjs (`FORMAT_VERSION = 1`, 8-column `CSV_COLUMNS`, key list in `buildExport`); `exportProblem` rejects any `format_version > FORMAT_VERSION` ("newer than this tool reads", BR4.2) and `csvToExport` rejects rows that are not exactly 8 columns, so a v2 bump must raise the constant, accept v1 and v2 in `exportProblem`/`parseExport`, and extend (or add per-version) CSV handling. Combine (src/actions.mjs `runCombine`) groups the newest export per (person, intent) and prints stage x person rows with `TEAM TOTAL`; it has no per-intent scope, so scope for the estimate must come from `intents.json` (`scope` per entry, values here `poc`, `refactor`, `express`, `express`; matched by `dirName`) or be written into the v2 export. The report path (`runReport` -> `formatIntentsReport`) and the export path (`collectRun`/`runExport`, active intent only) are separate and both need the hours headline wired in.
- **Risks / follow-up**: Existing tests will fail on purpose when the schema or layout changes (format_version 2 rejection test, hard-coded 1.2.0 version, exact intents table layout, CSV row asserts): the plan must name them. Rates must live outside src (`aidlc/stage-credits-rates.json`, project-local, found via `findProjectRoot`), with defaults for poc, refactor and express only; other scopes (the AI-DLC scope list is longer) need a stated fallback. The `--rates-file` flag must be added to `main` in cli.mjs for report, export and combine, and to `USAGE`, which tests match. Mixed v1/v2 combine needs a rule for v1 files that carry no scope or hours. SKILL.md says "show the output as is", so any new headline line is shown to the person unchanged.

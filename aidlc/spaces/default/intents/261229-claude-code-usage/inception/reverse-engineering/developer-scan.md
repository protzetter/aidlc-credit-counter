## Developer Code Scan Results

Repo: aidlc-credit-counter (unrecorded project-root repo). Intent: claude-code-usage. Depth: Standard. Breadth: focused scan of `aidlc-stage-credits/`. Nothing was run (no tests, no build, no program). Existing store verdict: STALE (built by intent hours-explanation).

### Scan Coverage
- **Analyzed deeply**: (all repo-relative, under the snapshot path `aidlc-stage-credits/`)
  - `aidlc-stage-credits/bin/aidlc-stage-credits.mjs`
  - `aidlc-stage-credits/src/lib.mjs`, `project.mjs`, `actions.mjs`, `cli.mjs`, `intents.mjs`, `rates.mjs`, `exportfile.mjs`, `dashboard.mjs`, `labels.mjs`, `explain.mjs`, `cocomo.mjs`, `complexity.mjs`, `progress.mjs`, `html.mjs`, `charts.mjs` (all read in full except the CSS and script strings at the end of `charts.mjs`)
  - `aidlc-stage-credits/dashboard/src/model.js` (full); `dashboard/src/Header.jsx`, `IntentCard.jsx`, `IntentDetail.jsx`, `App.jsx` (read where they show or take credits and money figures, not line by line); `dashboard/vite.config.js`, `dashboard/package.json`
  - `aidlc-stage-credits/package.json`, `SKILL.md`, `README.md` (sections "What it reads", "Export format", "Tests", "Known limits" read in full; the rest by headings)
  - `aidlc-stage-credits/test/credits.test.mjs`, `cli.test.mjs`, `dashboard.test.mjs`, `money.test.mjs`, `idle.test.mjs` (opening parts: fixture builders and first tests)
- **Skimmed only**: `aidlc-stage-credits/src/changes.mjs` (header, `parseFileWrites`, `writeSize`, `projectRelative`; export list for the rest), `src/adjust.mjs` and `src/assistant.mjs` (export lists only), the other 19 files in `aidlc-stage-credits/test/` (names and line counts), `aidlc-stage-credits/test/fixtures/real-sample/` (sizes and the head of `expected.json`), `dashboard/src/IntentList.jsx`, `Explanation.jsx`, `ProgressBar.jsx`, `main.jsx`, `Header.jsx` beyond the credits lines, `dashboard/src/styles.css` (line count only), `dashboard/test/model.test.mjs` and `frame.test.mjs` (names, one excerpt), `.github/workflows/test.yml` and `release.yml` (read, outside the snapshot paths, not deeply analyzed)
- **Left out**: `aidlc-stage-credits/dashboard/dist/` (committed build output `app.js`, `app.css`: noted, not opened), `aidlc-stage-credits/dashboard/node_modules/` (dependency folder, not listed). AI-DLC's own install (`.kiro/`, `.github/` aidlc and impeccable agents and skills, `aidlc/`) was not scanned or documented.

### Packages Found
- `aidlc-stage-credits` (1.15.1) — Node CLI package, `private: true`, no runtime dependencies — JavaScript ESM (`.mjs`) — reports Kiro credits per AI-DLC stage and intent, hours-saved estimates, exports, combine, HTML report and dashboard.
- `aidlc-stage-credits-dashboard` (1.15.1, `aidlc-stage-credits/dashboard/`) — separate npm package — JavaScript + JSX (React 19) built by Vite into `dist/app.js` and `dist/app.css` (committed) — the app the `dashboard` command embeds in one HTML file.

### Build System
- **Type**: CLI: none (run with `node`). Dashboard: Vite library build (iife, fixed names `app.js`, `app.css`, `emptyOutDir`).
- **Config Files**: `aidlc-stage-credits/package.json`, `aidlc-stage-credits/dashboard/package.json`, `dashboard/package-lock.json`, `dashboard/vite.config.js`, `dashboard/index.html`.
- **Build Dependencies**: `src/dashboard.mjs` `readBundle` reads `dashboard/dist/app.js` and `app.css` at run time; the CLI fails with "The dashboard app is not built" when either is missing or empty. Any change to `dashboard/src` needs `npm run build --prefix aidlc-stage-credits/dashboard` and a new commit of `dist/`.

### APIs Discovered
- Command line (`src/cli.mjs` `main`, `USAGE`) — `aidlc-stage-credits/bin/aidlc-stage-credits.mjs` — 7 actions: `report` (default), `export`, `combine`, `dashboard`, `artifacts`, `adjust`, `calibrate`; options `--intent`, `--rates-file`, `--adjust-file`, `--no-llm-adjust`, `--html`, `--force`, `--person`, `--assistant`, `--timeout`, `--all`, `--yes`. Each action returns `{stdout, stderr, exitCode}`; only the bin prints.
- Export file (`src/exportfile.mjs`) — JSON or CSV, `FORMAT_VERSION = 5` (line 5); `buildExport` (67), `exportProblem` (252), `parseExport` (315), CSV header lists `CSV_COLUMNS_V1` to `CSV_COLUMNS`. Reads v1 to v5, refuses a newer version.
- Dashboard data (`src/dashboard.mjs` `buildDashboardData`, line 53) — plain JSON embedded in `<script id="dashboard-data">`, `version: 1`.
- Rates file (`src/rates.mjs` `parseRates`, `loadRates`) — `aidlc/stage-credits-rates.json`; reserved keys `complexity`, `assistant`, `cocomo`, `money`; `money` is `{hourly_rate, credit_cost, currency}` with `DEFAULT_CREDIT_COST = 0.02` (line 203).
- Adjustments file `aidlc/stage-credits-adjustments.json` (format_version 1) — read and written by `adjust.mjs`/`project.mjs`.
- Consumed, not offered: Kiro `session.json` and `messages.jsonl`, AI-DLC audit markdown, `intents.json`, `aidlc-state.md`, `traceability.json`, `git log`, `PRODUCT.md`.

### Frameworks & Libraries
- Node.js >= 22 (`engines.node`) — runtime; `node:fs`, `node:os`, `node:path`, `node:child_process` (`execFileSync git log`, `spawnSync` for the assistant, no shell), `node:test`, `node:assert/strict`.
- react ^19.0.0, react-dom ^19.0.0 — dashboard app (runtime, bundled).
- vite ^8.4.6, @vitejs/plugin-react ^6.4.0 — dashboard build (dev). The earlier store said ^6.0.0 and ^4.3.4: the manifest changed.
- No third-party package in the CLI.

### Test Coverage
- **Test Directories**: `aidlc-stage-credits/test/` (24 `*.test.mjs` files plus `fake-assistant.mjs`: actions, adjust, artifacts, assistant, calibrate, charts, cli, cocomo, complexity, credits, dashboard-command, dashboard, description, exportfile, explain, figures, hours, html, idle, intents, money, progress, project, rate-table), `aidlc-stage-credits/test/fixtures/real-sample/` (`records.json`, `windows.json`, `expected.json`), `aidlc-stage-credits/dashboard/test/` (`model.test.mjs`, `frame.test.mjs`).
- **Test Frameworks**: `node:test` with `node:assert/strict`; `npm test` = `node --test test/*.test.mjs dashboard/test/*.test.mjs`.
- **Coverage Config**: absent. Tests build temp projects (`mkdtempSync`, `realpathSync`) with a fake `~/.kiro/sessions` folder (`ws/s1/session.json`, `messages.jsonl`) and an audit file; the `usage_summary` record builder is repeated in `credits.test.mjs`, `cli.test.mjs` and `dashboard.test.mjs`.

### Code Quality Indicators
- **Linting**: none found (no ESLint, Prettier or editorconfig in the package).
- **CI/CD**: `.github/workflows/test.yml` (Node 22, `npm test` in `aidlc-stage-credits`, on push and pull request) and `release.yml` (tag `v*`, checks the tag equals the package version, runs tests, then a `release` job with an environment approval and `npm pack`). Dependabot config exists at `.github/dependabot.yml` (name only).
- **Documentation**: `aidlc-stage-credits/README.md` (283 lines), `SKILL.md` (78 lines), `docs/estimation_user_manual.md`; JSDoc on most exports; business-rule tags (BR, FR, NFR) in comments. No TODO, FIXME, HACK or lint-suppression markers in `src`, `bin`, `dashboard/src` or `test`.

### Technical Debt Signals
- `src/actions.mjs` is 1,085 lines and holds all seven actions plus the combine text and HTML renderers; `src/cli.mjs` repeats one option loop per action (`cli.mjs` 94 to 321).
- Kiro is hard-wired as the only usage source: `bin` passes `join(homedir(), '.kiro', 'sessions')` (line 11); `project.mjs` `findSessions` (180), `readCreditRecords` (216), `readFileWrites` (349); every action that reads usage (`collectRun` 111, `collectReportRun` 168, `runCalibrate`) stops with `No Kiro data found: <path> does not exist.` and `No Kiro sessions found for <root>` when the Kiro folder or its sessions are missing. A project with only Claude Code usage would be refused today.
- The credit record is `{timestamp, credits}` (`lib.mjs` `parseCreditRecords`, 83) and the attribution outputs are single numbers per stage (`attribute` 123, `attributeIntents` `intents.mjs` 24); there is no field for a usage source, tokens or dollars.
- The word "credits" and the word "Kiro" are literals in `lib.mjs` `formatReport`, `intents.mjs` (`reportModel` head `credits`, `reportHtml`, `formatWithHours`), `actions.mjs` (`reportText`, `combineSectionText`, `combineHtml`, `runCalibrate`), `explain.mjs` (figure definitions), `charts.mjs` (series key `credits`), `SKILL.md`, and the dashboard (`Header.jsx` `Kiro credits`, `IntentCard.jsx`, `IntentDetail.jsx`, `IntentList.jsx` `LEGEND`); `labels.mjs` centralizes only the hours words.
- Money: `money.credit_cost` and `DEFAULT_CREDIT_COST` price Kiro credits only (`dashboard.mjs` `money.creditsCost = totals.total * creditCost`; Header text "after Kiro credits"). There is no price table for tokens.
- Export format v5 has one `credits` number per stage and `outside`; CSV is one fixed-width row type per stage plus an `outside` row (`csvToExport` 184 rejects any row not matching the exact width). A new column means v6 for JSON, CSV header, `exportProblem`, `parseExport` (which re-builds the object and drops unknown fields), `combineHours`, `combineSectionText` and `combineHtml`.
- Stage windows come from audit markdown with a single regex that assumes Timestamp, Event, Stage on consecutive lines (`lib.mjs` 13 to 36); this source stays unchanged for a second usage source.
- `dashboard/dist/` is committed build output: a source change needs a rebuild and no test compares `dist` with `src`.
- Open window handling differs between `runExport` (`collectRun`, `now`) and `report` (audit's last time).
- `commitsInWindow` in `project.mjs` is exported and not used by the actions read in this scan.

## Handoff Summary
- **Intent-relevant finding**: Usage reading, attribution, export, combine and dashboard all assume one source and one unit. Seams to extend: (1) `aidlc-stage-credits/bin/aidlc-stage-credits.mjs:11` passes only `~/.kiro/sessions` as `sessionsRoot`; (2) `src/project.mjs:180-230` (`findSessions`, `readCreditRecords`) and `src/lib.mjs:83-150` (`parseCreditRecords`, `attribute`) turn Kiro `messages.jsonl` `usage_summary` lines into `{timestamp, credits}` and sum them per stage window with half-open `start <= t < end`, latest-starting window wins (`src/intents.mjs:24-60`); a Claude Code reader must yield timestamped records (tokens by kind and model, so a price table can give dollars) that go through the same window attribution; (3) `src/actions.mjs:111` (`collectRun`), `:168` (`collectReportRun`) and `runCalibrate` refuse to run without Kiro sessions; (4) `src/exportfile.mjs` (v5, JSON and CSV, `parseExport` rebuilds objects and drops unknown fields) must become v6 with the new figures while still reading v1 to v5; (5) `src/actions.mjs:464-690` (`combineHours`, `combineHtml`, `runCombine`) merges per (person, intent) and sums only `credits`; (6) `src/dashboard.mjs:53` `buildDashboardData` (`version: 1`) and the dashboard JSX/`model.js` show `Kiro credits` and a Kiro-priced `money` block; (7) price table fits the existing `money` entry of the rates file (`rates.mjs:203-225`, `parseMoney`) or a sibling reserved key, parsed with the same named-field errors; (8) the hours-saved path (`computeHours`, `resolveHours`, `stageElapsedHours`) does not read credits and stays unchanged, as the intent requires.
- **Risks / follow-up**: Claude Code session files were not read (outside the project); their format, token fields and timestamps are an open assumption for the next stages. Tests duplicate the Kiro record builder in three files and pin exact text and column widths (whole-output equality in `actions.test.mjs`, `explain.test.mjs`, `hours.test.mjs`, `cli.test.mjs`), so any added column or label changes many expectations. `explain.mjs` text and `README.md`/`SKILL.md` describe credits and Kiro only. The committed `dashboard/dist/` must be rebuilt after any change in `dashboard/src`. The existing `expected.json` figure check is marked `confirmed_by_hand: true`. The earlier store's version, vite and plugin-react figures were stale and are corrected in this run's artifacts.

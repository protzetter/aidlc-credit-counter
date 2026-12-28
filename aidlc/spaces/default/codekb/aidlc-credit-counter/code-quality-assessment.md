# Code Quality Assessment
## Quick ratings
| Aspect | Rating | Evidence |
|---|---|---|
| Naming clarity | good | descriptive modules and functions; BR/FR/NFR tags in comments |
| Function size | fair | small pure functions, but `collectReportRun`, `runCalibrate`, `runAdjust`, `combineHours`, `combineHtml`, `reportModel`, `reportHtml` run 60 to 150 lines; `actions.mjs` is about 1,060 lines |
| Error handling | good | every action returns a message and exit code; file errors name file and field; bare `catch {}` skips unreadable sessions, audit shards and lines silently |
| Test presence | good | a `node:test` file per module area, a figure check on anonymized real records, and `dashboard/test/model.test.mjs`; nothing run |
| Duplication | fair | hour labels repeated as literals (below); hours columns owned by `reportModel`, `reportText` and `combineHours`; two attribution paths; per-action option loops in `cli.main` |
| Dead code | good | `commitsInWindow` (project.mjs) exported but unused; otherwise none noticed |
## Tests, lint, CI, docs
- Tests: `node:test`, offline, synchronous, temp-folder fixtures; no coverage config. Tests pin exact text and HTML on purpose.
- Tests that pin hour labels (details in the intent's developer-scan.md): `test/explain.test.mjs` (definition sentences, row texts, `cocomo h`), `test/actions.test.mjs` (heads, headline, whole-output equality ~1036-1073, `cocomo h:` guards), `test/hours.test.mjs` (head regex ~175, headline), `test/cli.test.mjs` (~125), `test/charts.test.mjs` and `test/html.test.mjs` (`<title>... h</title>`), `dashboard/test/model.test.mjs` (~125-127). Whole-output and head tests depend on text column widths.
- Lint/format: none found. CI: `test.yml` runs the tests; `release.yml` exists (not read).
- Docs: README.md, aidlc-stage-credits/README.md, SKILL.md and docs/estimation_user_manual.md use the same labels; JSDoc on most exports. No TODO, FIXME, HACK or eslint-disable markers found by the earlier grep.
## Technical debt and findings
1. Dependence on Kiro's undocumented session format: a change gives silent zeros or `n/a`; no format guard.
2. Audit parsing assumes field order (Timestamp, Event, Stage on consecutive lines) in one regex (`parseStageWindows`).
3. Attribution limits: credits between stages land on "outside"; the running stage shows 0 until its turn ends; `export` credits use `now` for open windows while `report` ends them at the audit's last time.
4. Elapsed hours are wall clock and include idle time, so `actual h` and `saved h` are noisy and may be negative.
5. COCOMO size is partial (only Kiro's three write tools count); calibration rests on few intents.
6. Hard-coded values: manual-hours table, limits 20 / 45, multiplier range, COCOMO tables, skip list in `changes.mjs`, label strings that tests match.
7. Hour labels are literals in `explain.mjs`, `intents.mjs`, `actions.mjs`, `charts.mjs` and the dashboard JSX/`model.js`; no shared constant, so a rename touches about ten source places, seven test files, four docs, and needs a rebuild of the committed `dashboard/dist`.
8. The explain model does not receive the rate table (`loaded.rates`, `loaded.source`) or the intent's scope; the block names the table's source only.
9. `dist/` is committed build output: a stale bundle keeps old labels in `dashboard` pages; no test compares `dist` with `src`.
10. Coverage gap of this scan: `lib.mjs`, `project.mjs`, `adjust.mjs`, `assistant.mjs`, `changes.mjs`, `bin`, the fixtures, `styles.css`, CI files and `dashboard/node_modules` were not read in depth; docs were grepped for labels only.

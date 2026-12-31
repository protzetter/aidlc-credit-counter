# Code Quality Assessment
## Quick ratings
| Aspect | Rating | Evidence |
|---|---|---|
| Naming clarity | good | descriptive modules and functions; BR/FR/NFR tags in comments |
| Function size | fair | small pure functions, but `collectReportRun`, `runCalibrate`, `runAdjust`, `combineHours`, `combineHtml`, `reportModel`, `reportHtml`, `explainModel` and `runCombine` run 60 to 160 lines; `actions.mjs` is 1,085 lines; `cli.main` is about 230 lines |
| Error handling | good | every action returns a message and exit code; file errors name file and field; bare `catch {}` skips unreadable sessions, audit shards and lines silently |
| Test presence | good | a `node:test` file per module area (24 plus 2 for the dashboard), a figure check on anonymized real records, tests that run the CLI end to end on temp projects; nothing run |
| Duplication | fair | the Kiro `usage_summary` line builder is repeated in `credits.test.mjs`, `cli.test.mjs` and `dashboard.test.mjs`; hours columns owned by `reportModel`, `reportText` and `combineHours`; two attribution paths (`attribute`, `attributeIntents`); per-action option loops in `cli.main` |
| Dead code | good | `commitsInWindow` (project.mjs) exported but unused by the actions read; otherwise none noticed |
## Tests, lint, CI, docs
- Tests: `node:test`, offline, synchronous, temp-folder fixtures (`mkdtempSync`, `realpathSync`); no coverage config. Tests pin exact text and HTML on purpose (whole-output equality, column widths). Test shape for usage: a fake sessions folder `ws/s1/session.json` + `messages.jsonl`, an audit file, then `main` or `run*`. Hours words are now pinned from `LABELS`; the dashboard `model.test.mjs` and `frame.test.mjs` cover the pure helpers and the stylesheet rules.
- Figure check: `test/figures.test.mjs` against `test/fixtures/real-sample/` (`confirmed_by_hand: true`); this is the only test that compares figures with real Kiro data.
- Lint/format: none found. CI: `test.yml` runs the tests on Node 22 on every push and pull request; `release.yml` checks that the tag equals the package version, runs the tests and, after a required reviewer, runs `npm pack`. No build step for the dashboard in CI.
- Docs: README.md (283 lines: install, commands, hours, COCOMO, adjustments, complexity, "What it reads", "Export format", tests, known limits), SKILL.md, `docs/estimation_user_manual.md`; all say Kiro and credits only; JSDoc on most exports. No TODO, FIXME, HACK or lint-suppression marker found by grep in `src`, `bin`, `dashboard/src` and `test`.
## Technical debt and findings
1. Dependence on Kiro's undocumented session format: a change gives silent zeros; no format guard. The same will hold for any second source.
2. Audit parsing assumes field order (Timestamp, Event, Stage on consecutive lines) in one regex (`parseStageWindows`).
3. Attribution limits: credits between stages land on "outside"; the running stage shows 0 until its turn ends; `export` credits use `now` for open windows while `report` ends them at the audit's last time.
4. Elapsed hours are wall clock minus detected waiting (gap of 15 minutes before a person's message, approval-gate waits, 3 hours of silence), so `actual hours` and `saved hours` remain estimates and may be negative.
5. COCOMO size is partial (only Kiro's three write tools count); calibration rests on few intents.
6. Hard-coded values: manual-hours table, limits 20 / 45, multiplier range, COCOMO tables, idle limits (15 minutes, 3 hours), skip list in `changes.mjs`, `DEFAULT_CREDIT_COST` 0.02, text strings that tests match.
7. One usage source and one unit: the record is `{timestamp, credits}`; there is no source tag, no token count and no dollar figure anywhere in `lib`, `intents`, `exportfile`, `dashboard` or the app. "credits" and "Kiro" are literals in about ten source places and in README, SKILL.md and the manual (`labels.mjs` covers hours words only).
8. A project without Kiro data cannot run `report`, `dashboard`, `export` or `calibrate`: each stops on `No Kiro data found` or `No Kiro sessions found`. `export` and `report` also require an active intent and an audit file.
9. Export format growth is costly: each version adds a field in `buildExport`, `exportProblem`, `csvToExport`, `parseExport`, the CSV column list, `combineHours` and tests; `parseExport` rebuilds the object, so a new field is dropped unless added there; the CSV reader accepts only exact widths.
10. `dashboard/dist/` is committed build output: a stale bundle keeps old labels in `dashboard` pages; no test compares `dist` with `src`; CI does not build it.
11. `README.md` "Known limits" and the figure check cover Kiro only; the project documents no Claude Code data and this scan read none (outside the project).
12. Coverage gap of this scan: `adjust.mjs`, `assistant.mjs`, most of `changes.mjs`, `styles.css`, most test bodies, `Explanation.jsx` and `ProgressBar.jsx`, the CSS and script text of `charts.mjs`, and `docs/`, `.github/` and `dashboard/dist/` (not opened) were not read in depth.

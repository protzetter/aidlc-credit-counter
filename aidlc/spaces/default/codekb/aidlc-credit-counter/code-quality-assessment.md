# Code Quality Assessment
## Quick ratings
| Aspect | Rating | Evidence |
|---|---|---|
| Naming clarity | good | descriptive modules and functions; BR/FR/NFR tags in comments |
| Function size | fair | small pure functions, but `runReport`, `runCalibrate`, `runAdjust`, `combineHours`, `combineHtml`, `reportModel`, `reportHtml` run 60 to 150 lines; `actions.mjs` is about 950 lines |
| Error handling | good | every action returns a message and exit code; file errors name file and field; bare `catch {}` skips unreadable sessions, audit shards and lines silently |
| Test presence | good | a `node:test` file per module area plus a figure check on anonymized real records; counts not verified (nothing run) |
| Duplication | fair | hours columns owned by several renderers (`reportModel`, `reportText`, `combineHours`); two attribution paths (`lib.attribute`, `attributeIntents`); per-action option loops in `cli.main` |
| Dead code | good | `commitsInWindow` (project.mjs) exported but unused by actions; otherwise none noticed |
## Tests, lint, CI, docs
- Tests: `node:test`, offline, synchronous, temp-folder fixtures; no coverage config. Layout tests pin exact text output (`hours.test.mjs`, `intents.test.mjs`) and HTML (`html.test.mjs`, `charts.test.mjs`); changing the report columns or HTML breaks them on purpose.
- Lint/format: none found. CI: `test.yml` runs `npm test` on Node 22 (recorded earlier, not re-read).
- Docs: README.md and SKILL.md exist (not read this run); JSDoc on most exports. No TODO, FIXME, HACK or eslint-disable markers in src, bin or test (grep).
## Technical debt and findings
1. Dependence on Kiro's undocumented session format: a change gives silent zeros or `n/a` cocomo; no format guard.
2. Audit parsing assumes field order (Timestamp, Event, Stage on consecutive lines) in one regex (`parseStageWindows`). A UI that shows progress inherits this.
3. Attribution limits: credits between stages land on "outside"; the running stage shows 0 until its turn ends; `export` credits use `now` for open windows while `report` ends them at the audit's last time.
4. Elapsed hours are wall clock and include idle time, so `actual h` and `saved h` are noisy and may be negative (the page marks negative saved hours with a triangle).
5. COCOMO size is partial (only Kiro's three write tools count); gross counting counts rewrites again; `net` mode exists since 1.11.0; calibration rests on few intents (`calibrate` warns for 1 or 2).
6. Hard-coded values: manual-hours table, limits 20 / 45, multiplier range, COCOMO tables, skip list in `changes.mjs`, label strings that tests match.
7. Report data has no object API: `runReport` returns only text. A UI must duplicate the `runReport` pipeline or a JSON output must be added (see architecture.md "Dashboard data seams"). The pipeline helpers are pure and exported, so duplication is a short composition, not a rewrite.
8. Progress per intent is not computed anywhere; the full stage set per scope is not in this package.
9. Coverage gap of this scan: `cocomo.mjs`, `changes.mjs`, `explain.mjs`, `charts.mjs`, `complexity.mjs`, `adjust.mjs`, `assistant.mjs` were skimmed; tests, README, SKILL.md and CI were not opened.

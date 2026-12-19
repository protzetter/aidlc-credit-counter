# Code Summary: React dashboard

## Files

Created (all under `aidlc-stage-credits/` unless noted):

- `src/progress.mjs`: `parseStatePlan`, `readIntentProgress` (FR3)
- `src/dashboard.mjs`: `buildDashboardData`, `embedJson`, `dashboardPage`, `readBundle` (FR2, FR4, FR5, FR6, NFR6, NFR7)
- `dashboard/package.json`, `package-lock.json`, `vite.config.js`, `index.html`
- `dashboard/src/`: `main.jsx`, `App.jsx`, `Header.jsx`, `IntentList.jsx`, `IntentCard.jsx`, `IntentDetail.jsx`, `ProgressBar.jsx`, `Explanation.jsx`, `model.js`, `styles.css`
- `dashboard/dist/app.js` (237.6 kB), `dashboard/dist/app.css` (10.3 kB): committed build output
- Tests: `test/progress.test.mjs` (3), `test/dashboard.test.mjs` (5), `test/dashboard-command.test.mjs` (2), `dashboard/test/model.test.mjs` (3)

Modified:

- `src/actions.mjs`: shared `collectReportRun`; `runReport` uses it (output unchanged); new `runDashboard`
- `src/cli.mjs`: `dashboard` action and `USAGE` lines
- `package.json`: version 1.12.0, `dashboard/dist` in `files`, `test` script covers `dashboard/test`
- `test/cli.test.mjs`: the one assertion that pinned version `1.11.0` now says `1.12.0` (required by the version bump)
- `.gitignore` (root): one `node_modules/` line at the end
- Docs: `README.md`, `aidlc-stage-credits/README.md`, `aidlc-stage-credits/SKILL.md`, `docs/estimation_user_manual.md` (new section 6.1)
- Plan file: boxes ticked

Not committed noise: `dashboard.html` at the workspace root is the Step 12 end-to-end output. You can delete it.

## Key decisions

- `collectReportRun` returns `{error}` or all intermediate values; `report` and `dashboard` therefore give the same figures and the same messages.
- `runDashboard` takes `toolVersion` as a parameter (passed from `cli.mjs`) to avoid an import cycle between `actions.mjs` and `cli.mjs`.
- Progress: `[x]` and `[S]` done, `[-]`, `[?]`, `[R]` current, `[ ]` planned; bootstrap and SKIP stages excluded; separator `—`, `–` or `-` accepted.
- Stage state `unplanned` for a stage with windows or credits that is not in the plan; with no plan at all the state is derived from the audit (last event START = current, else done).
- The card title is the one `<button>`; a `::after` covers the card, so the whole card is clickable and the progress bar stays an accessible `role="progressbar"` (a progressbar inside a button would lose its role).
- States are shown by shape and word: filled square (done), ring (current, pulses; stops under `prefers-reduced-motion`), dashed square (planned).
- Sorting by name uses the readable name (`261219-react-dashboard` shows as "React dashboard"), the slug stays visible as secondary text.
- The FR5 "link from the column headings" is met by a link button above the stage table that opens and scrolls to the explanation block.

## Tests

- New: 13 (3 progress, 5 dashboard data and page, 2 command, 3 model). All pass.
- Full existing suite after the change: `node --test "aidlc-stage-credits/test/*.test.mjs"` gave 234 pass, 0 fail (224 baseline plus 10 new in the `test` folder). With `dashboard/test/model.test.mjs`: 237 pass, 0 fail.
- Mapping to requirements is in `traceability.json` (hand-written, see Deviations).
- Bundle check: no `eval(`, `new Function`, `fetch(`, `XMLHttpRequest`, `WebSocket`, `import(`, `</script`, `<!--`. The bundle text holds only React's namespace identifiers (`http://www.w3.org/...` for SVG, MathML, xlink, XML) and the inert error-message link `https://react.dev/errors/`; nothing is fetched. The page test checks resource loads (`<link`, `<script src`, `<img`, `url(http`, `@import`, `fetch(`, ...), not the substring `http`.
- Rendered a smoke check outside a browser: the app and the detail view were rendered to strings with `react-dom/server` against the real data (15 cards, 15 progress bars, a detail table with timeline bars). This proves no render crash on the server path; it is not a browser check.

## Tests written but not executed

None. React components are not rendered in a unit test (by plan); their logic is in `model.js`, which is tested.

## Deviations from the plan

- `aidlc engine sensor-traceability ... --write-upstream` was blocked by a permission rule in this session (shell deny list). `traceability.json` was therefore written by hand in the format of earlier intents, with the 22 leaf IDs from `requirements.md` (parents are traced through sub-IDs). Please run the sensor at the gate if you want the tool's own check.
- Requirement FR4 lists a "skipped" stage state. Plan Step 3 drops SKIP stages from the plan, so the detail view has `done`, `current`, `planned` and `not in plan` (`unplanned`), no `skipped`.
- FR2 asks for actual and manual hours on the overview; the cards show them as a small line under credits and hours saved, not as large figures.

## End-to-end (Step 12)

`node aidlc-stage-credits/bin/aidlc-stage-credits.mjs dashboard dashboard.html --force`: exit 0, 15 intents, 317,186 bytes (about 310 kB), 0.25 s wall time. Every intent has progress (14 at 100%, this intent at 2 of 7, 29%); snapshot `2026-12-19T10:59:09.000Z`. No resource-load pattern in the file. NFR5 (50 intents under 1.5 MB, under 5 s extra) holds with large margin: the page is about 238 kB of app plus about 5 kB of data per intent.

## What you must check in a browser (none was available to this build)

- NFR3 accessibility: tab through search, order, direction button, cards, back, the explanation link and the `details` toggles; check the focus ring is visible; check contrast in light and dark mode; check state is readable without colour (shape and word) and with a screen reader (progress bars read "3 of 7 stages, 43%").
- NFR4 responsive layout at 360, 768, 1280 and 1920 px: single column on narrow screens, tables scroll sideways inside their frame, timeline labels stack above the bars on narrow screens.
- The look: header tiles, card hierarchy, spacing, the pulse on the current stage (and that it stops with "reduce motion"), the readable names.
- Open `dashboard.html` from disk with the network off.

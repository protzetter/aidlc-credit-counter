# Test Results

Run date: 2026-12-28. Node v22, macOS. Bugfix scope, Minimal test strategy.

## Build

| Step | Command | Result |
|---|---|---|
| Dashboard bundle | `npm run build --prefix aidlc-stage-credits/dashboard` | Success. 34 modules, `dist/app.js` 245.87 kB (gzip 76.46 kB), `dist/app.css` 16.48 kB (gzip 4.02 kB), built in 412 ms |
| Command-line tool | none (plain Node ESM) | not applicable |

## Unit tests

| Command | Total | Passed | Failed | Skipped |
|---|---|---|---|---|
| `node --test aidlc-stage-credits/test/rate-table.test.mjs aidlc-stage-credits/test/explain.test.mjs aidlc-stage-credits/test/hours.test.mjs aidlc-stage-credits/test/actions.test.mjs aidlc-stage-credits/test/charts.test.mjs aidlc-stage-credits/test/html.test.mjs aidlc-stage-credits/test/cli.test.mjs aidlc-stage-credits/test/calibrate.test.mjs aidlc-stage-credits/dashboard/test/model.test.mjs aidlc-stage-credits/dashboard/test/frame.test.mjs` (this work's files) | 156 | 156 | 0 | 0 |
| `npm test --prefix aidlc-stage-credits` (whole package) | 267 | 267 | 0 | 0 |

Before this work the package had 247 passing tests; 20 were added (a new file `test/rate-table.test.mjs` with 7, new regressions in `test/explain.test.mjs` and `test/actions.test.mjs`, and `dashboard/test/frame.test.mjs` with 1). No test failed, so no failure handling and no loop-back ran. Changed pinned strings are listed in `construction/code-generation/code-summary.md`.

Coverage: none configured; no floor applies to the bugfix scope; none reported.

## Other checks

| Check | Method | Result |
|---|---|---|
| Traceability | `aidlc engine sensor-traceability --stage build-and-test` | pass, 30 IDs covered, none uncovered |
| Real report output | `report` on this project, read by the developer and again by the review | block has five headings; no line over 100 characters; no `h` unit or `adj ` label in `src`, `bin`, the dashboard source or the outputs |
| Combine | two exports, `combine` | block carries "computed from the rates in effect on the machine running combine"; a scope with no entry shows the default table |
| Dashboard | `dashboard dashboard.html --force`, screenshots of the explanation at 1440 and 390 px | table inside a bordered frame, `(used)` on the used level; no sideways page scroll at 390 px; the caption is cut at the frame edge until the table is scrolled |

## Not run, and why

- No integration, performance or security instruction files: the Minimal strategy asks for none.
- The screenshots came from the Impeccable screenshot tool. I did not confirm which browser engine it uses, so the 390 px layout counts as Node and tool evidence, not as a real-browser run.

## Target Verification Matrix

See `build-and-test-summary.md`.

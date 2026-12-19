# Test Results

Run date: 2026-12-19. Node v22.22.3, macOS. Express scope, Minimal test strategy.

## Build

| Step | Command | Result |
|---|---|---|
| Dashboard bundle | `npm run build --prefix aidlc-stage-credits/dashboard` | Success. 34 modules, `dist/app.js` 237.60 kB (gzip 73.80 kB), `dist/app.css` 10.35 kB, built in 324 ms |
| Command-line tool | none (plain Node ESM) | not applicable |

## Unit tests

| Command | Total | Passed | Failed | Skipped |
|---|---|---|---|---|
| `node --test aidlc-stage-credits/test/progress.test.mjs aidlc-stage-credits/test/dashboard.test.mjs aidlc-stage-credits/test/dashboard-command.test.mjs aidlc-stage-credits/dashboard/test/model.test.mjs` (this work's tests) | 13 | 13 | 0 | 0 |
| `node --test "aidlc-stage-credits/test/*.test.mjs"` (existing folder, includes 10 new tests) | 234 | 234 | 0 | 0 |
| `npm test --prefix aidlc-stage-credits` (whole package: `test/*.test.mjs` and `dashboard/test/*.test.mjs`) | 237 | 237 | 0 | 0 |

The baseline before this work was 224 passing tests; 13 were added. No failures, so no failure handling and no loop-back ran. One existing assertion (the pinned tool version in `test/cli.test.mjs`) was updated for the 1.12.0 bump (see `code-summary.md`).

Coverage: none configured and no floor applies to the express plan; none reported.

## Other checks

| Check | Command or method | Result |
|---|---|---|
| Output size, 15 intents (this project) | `dashboard.html` | 317,186 bytes |
| Output size, 50 intents | The real page's data repeated to 50 intents, page shell unchanged, measured in Node | about 446,069 bytes |
| Run time | `time node aidlc-stage-credits/bin/aidlc-stage-credits.mjs dashboard dashboard.html --force` | 0.234 s total for 15 intents |
| Progress for every intent | Data in the page | 15 intents, each with a progress value (this intent 2 of 7 when written) |
| Traceability | `aidlc engine sensor-traceability --stage build-and-test` | pass, 22 of 22 IDs covered, none uncovered |

## Not run, and why

- The page was not opened in a browser (no browser is available to this run). The React components were rendered to strings on the real data during Code Generation (15 cards, 15 progress bars), which is Node evidence only, not browser evidence.
- No integration, performance, security or contract test files were generated: the Minimal strategy asks for none.

## Target Verification Matrix

See `build-and-test-summary.md`.

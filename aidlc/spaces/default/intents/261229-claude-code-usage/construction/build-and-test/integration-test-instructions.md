# Integration Test Instructions

Key boundaries of the Claude Code change, and where each is already tested. All run with the full-suite command (`node --test aidlc-stage-credits/test/*.test.mjs aidlc-stage-credits/dashboard/test/*.test.mjs`) from the workspace root. Each builds a temporary project, a fake Kiro sessions folder and a fake Claude Code folder, and calls `main` or a `run*` action, so nothing real is read.

## Boundaries

| Boundary | What is checked | Test files |
|----------|-----------------|------------|
| Session files to usage records | Folder matching by working folder, repeated message ids (highest output wins), bad lines, empty and `<synthetic>` records, streaming read | `test/claude.test.mjs`, `test/usage.test.mjs`, `test/claude-usage.test.mjs` |
| Usage records to stage figures | Attribution by stage window for both tools, n/a versus 0, partial and incomplete counts, hours unchanged | `test/intents.test.mjs`, `test/hours.test.mjs`, `test/figures.test.mjs`, `test/claude-usage.test.mjs` |
| Prices to dollars | Longest-prefix price, exact pico-dollar sums, cents half up, unpriced models, bad `prices` entries | `test/prices.test.mjs`, `test/rate-table.test.mjs`, `test/money.test.mjs` |
| Action to output | `report`, `export`, `calibrate`, `combine` and `dashboard` with Kiro only, Claude Code only and both; the no-data stop naming both folders | `test/actions.test.mjs`, `test/cli.test.mjs`, `test/credits.test.mjs`, `test/dashboard-command.test.mjs` |
| Export version 6 to `combine` | JSON and CSV round trip, versions 1 to 5 still read, version 7 refused, mixed versions, partial across exports, price table date note | `test/exportfile.test.mjs`, `test/actions.test.mjs` |
| Data to dashboard page | Embedded data shape, model controls reachable by keyboard, labels and explanation text | `test/dashboard.test.mjs`, `dashboard/test/model.test.mjs`, `dashboard/test/frame.test.mjs` |

## Test data

- `aidlc-stage-credits/test/fixtures/claude-sample/`: three invented sessions and `expected.json`, worked out by hand. No real prompt text is in them.
- The 100 MB read test generates its folder at run time in a temp folder and removes it.

## Not covered here

- A real Claude Code session on a machine that records `Write`, `Edit` or `MultiEdit` calls, and a look at the dashboard in a real browser. Before a release, run `report` once against a real session and open a generated dashboard page.

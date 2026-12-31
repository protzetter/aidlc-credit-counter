# Unit Test Instructions

Package: `aidlc-stage-credits/` (plain Node 22, built-in test runner `node:test`, no test dependencies). This change is one iteration with no Units, so the commands below are scoped by test file. Run each from the workspace root exactly as written.

## Test framework setup

No new framework or configuration. The package's own script is `node --test test/*.test.mjs dashboard/test/*.test.mjs`. New tests are plain `.test.mjs` files that use `node:test` and `node:assert/strict`, build a temp folder with `realpathSync(mkdtempSync(...))`, write fixture files, and call `main` or a `run*` action, as the existing tests do. The dashboard tests need the built bundle in `aidlc-stage-credits/dashboard/dist/`, which Step 23 of the plan rebuilds.

## Commands

Baseline (Step 2), before any change:

```
node --test --test-reporter=spec aidlc-stage-credits/test/*.test.mjs aidlc-stage-credits/dashboard/test/*.test.mjs
```

New and changed test files, by plan step:

```
node --test aidlc-stage-credits/test/prices.test.mjs
node --test aidlc-stage-credits/test/claude.test.mjs
node --test aidlc-stage-credits/test/usage.test.mjs
node --test aidlc-stage-credits/test/intents.test.mjs aidlc-stage-credits/test/hours.test.mjs aidlc-stage-credits/test/figures.test.mjs
node --test aidlc-stage-credits/test/rate-table.test.mjs aidlc-stage-credits/test/money.test.mjs aidlc-stage-credits/test/explain.test.mjs aidlc-stage-credits/test/html.test.mjs aidlc-stage-credits/test/actions.test.mjs aidlc-stage-credits/test/cli.test.mjs aidlc-stage-credits/test/credits.test.mjs
node --test aidlc-stage-credits/test/exportfile.test.mjs
node --test aidlc-stage-credits/test/dashboard.test.mjs aidlc-stage-credits/test/dashboard-command.test.mjs aidlc-stage-credits/dashboard/test/model.test.mjs aidlc-stage-credits/dashboard/test/frame.test.mjs
```

All tests of the package (Step 25 and the unit-scoped command of record for this change):

```
node --test aidlc-stage-credits/test/*.test.mjs aidlc-stage-credits/dashboard/test/*.test.mjs
```

## Expected coverage targets

The `refactor` scope adds no coverage floor and the repository has no coverage threshold configured, so none is set here and none is lowered. Every rule `BR1.1` to `BR7.1` and every requirement `FR1.1` to `FR6.2` has at least one test; `NFR1` is tested by exact comparison against `test/fixtures/claude-sample/expected.json`, which is worked out by hand.

## Mocking and stubbing

- No network, no real home folder: the Claude Code root and the Kiro root are folders under the temp project, passed as `env.claudeRoot` and `env.sessionsRoot`.
- Claude Code session files are hand-made fixtures with invented sessions, ids and text. No real prompt or message text is copied into the repository.
- Dates and `now` are passed in, as the existing tests do. The built-in price table's values are compared with an inline copy of a few expected prices, so an update of the table is a deliberate test change.

## Test data management

- `test/fixtures/claude-sample/` holds the three hand-made sessions, the expected figures and the as-of date of the price table used.
- The 100 MB read test generates its folder in a temp directory at run time and removes it; nothing large is committed.
- Tests that change expectations of existing output update them in the same file and say why in a comment naming the rule (for example BR3.1).

## Tests written but possibly not run here

None planned. The 100 MB read-speed test depends on the machine; the target is 10 seconds or less on a normal laptop.

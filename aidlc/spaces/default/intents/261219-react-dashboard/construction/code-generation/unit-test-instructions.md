# Unit Test Instructions: React dashboard

## Framework and setup

- Runner: the Node built-in test runner (`node --test`), Node 22. It is already used by `aidlc-stage-credits`; no new test dependency.
- Test style: one `.test.mjs` file per component, fixtures built in temporary folders (as `test/actions.test.mjs` does). No mocks of the file system.
- Strategy: Minimal (one verifiable test per requirement with code behind it, a happy-path unit test per component), test-after ordering, about 13 tests.
- NFR3 (accessibility) and NFR4 (responsive layout) are checked by the person in a browser; they are not unit tested.

## Commands (run as written from the workspace root)

Unit-scoped, by component:

```
node --test aidlc-stage-credits/test/progress.test.mjs
node --test aidlc-stage-credits/test/dashboard.test.mjs
node --test aidlc-stage-credits/test/dashboard-command.test.mjs
node --test aidlc-stage-credits/dashboard/test/model.test.mjs
```

All four of this unit's files in one run:

```
node --test aidlc-stage-credits/test/progress.test.mjs aidlc-stage-credits/test/dashboard.test.mjs aidlc-stage-credits/test/dashboard-command.test.mjs aidlc-stage-credits/dashboard/test/model.test.mjs
```

The existing suite must stay green (baseline taken in Step 2):

```
node --test "aidlc-stage-credits/test/*.test.mjs"
```

Building the bundle (not a test; needs network once for `npm install`):

```
npm install --prefix aidlc-stage-credits/dashboard
npm run build --prefix aidlc-stage-credits/dashboard
```

## Tests by requirement

| Test file | Test | Requirement |
|---|---|---|
| progress.test.mjs | counts done and planned stages, percent, excludes bootstrap and SKIP stages, `[S]` counts as done | FR3.1 |
| progress.test.mjs | current stage and its state words for `[-]`, `[?]`, `[R]`; complete intent | FR3.2 |
| progress.test.mjs | missing or empty state file gives `available:false` | FR3.3 |
| dashboard.test.mjs | data holds every intent with its figures, stage states, windows; project totals add up | FR2, FR2.1, FR4, FR4.1, FR4.2, FR5 |
| dashboard.test.mjs | snapshot time is the newest audit time | FR6 |
| dashboard.test.mjs | hostile intent name cannot end the data block or run as script | NFR6 |
| dashboard.test.mjs | same input gives identical bytes; page has no external resource and no `eval(` | NFR1, NFR7 |
| dashboard.test.mjs | built bundle files exist and are not empty | FR7, NFR2 |
| dashboard-command.test.mjs | `dashboard <file>` writes the page, exit 0; refuses an existing file without `--force` | FR1, FR1.1 |
| dashboard-command.test.mjs | `--intent` limits the intents; unknown intent refused; no project gives the `report` message and writes no file | FR1.2, FR1.3 |
| model.test.mjs | sort by name, credits, saved, progress; filter by name | FR2.2 |
| model.test.mjs | progress label, `progress not available`, state words | FR3.2, FR3.3 |
| model.test.mjs | stage row marks for `no rate` and limited multiplier | FR4.2 |

## Expected coverage

No line-coverage floor applies to the express plan. The Node runner coverage option is not configured; none is reported.

## Mocking and test data

- Project and Kiro sessions folders are created in a temporary directory per test and removed after it.
- `aidlc-state.md` samples are inline strings copied from the real layout (`- [x] stage — EXECUTE`).
- The React components are not rendered in a test; their logic lives in `model.js`, which is tested directly.

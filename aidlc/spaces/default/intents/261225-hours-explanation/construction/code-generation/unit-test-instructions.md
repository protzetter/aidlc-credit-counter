# Unit Test Instructions: a clearer "How the hours are worked out" block

## Framework and setup

- Runner: the Node built-in test runner (`node --test`), Node 22, already used by the package. No new test dependency.
- Style: one `.test.mjs` file per component, fixtures in temporary folders as the existing tests do. No mocks of the file system.
- Strategy: Minimal with the bugfix floor: one targeted regression for each of FR1, FR3, FR5, FR6 and FR8, and the existing suite stays green. About 14 new tests; about 60 existing assertions change their pinned strings to the new words (each change is listed in `code-summary.md`).
- NFR4 (heading order, scoped headers) is checked by the HTML tests; contrast and layout at 390 px are checked by screenshots in Step 12.

## Commands (run as written from the workspace root)

Unit-scoped, by component:

```
node --test aidlc-stage-credits/test/rate-table.test.mjs
node --test aidlc-stage-credits/test/explain.test.mjs
node --test aidlc-stage-credits/test/hours.test.mjs
node --test aidlc-stage-credits/test/actions.test.mjs
node --test aidlc-stage-credits/test/charts.test.mjs aidlc-stage-credits/test/html.test.mjs aidlc-stage-credits/test/cli.test.mjs aidlc-stage-credits/test/calibrate.test.mjs
node --test aidlc-stage-credits/dashboard/test/model.test.mjs
```

All of this unit's files in one run:

```
node --test aidlc-stage-credits/test/rate-table.test.mjs aidlc-stage-credits/test/explain.test.mjs aidlc-stage-credits/test/hours.test.mjs aidlc-stage-credits/test/actions.test.mjs aidlc-stage-credits/test/charts.test.mjs aidlc-stage-credits/test/html.test.mjs aidlc-stage-credits/test/cli.test.mjs aidlc-stage-credits/test/calibrate.test.mjs aidlc-stage-credits/dashboard/test/model.test.mjs
```

The whole package must stay green (247 tests before this work):

```
npm test --prefix aidlc-stage-credits
```

Rebuilding the dashboard bundle (not a test; needs the installed dev tools):

```
npm run build --prefix aidlc-stage-credits/dashboard
```

## Tests by requirement

| Test file | Test | Requirement |
|---|---|---|
| explain.test.mjs | regression `FR1`: text report, combine text, calibrate text and both HTML pages contain no `h` unit or `adj ` label; export files keep `elapsed_hours` and `cocomo_hours` | FR1, FR1.1, FR1.2, FR1.3, FR1.6 |
| hours.test.mjs, actions.test.mjs, charts.test.mjs, html.test.mjs, cli.test.mjs, calibrate.test.mjs | existing assertions updated to the new headings, headline, chart titles and widths; the `cocomo h:` guards now guard `COCOMO hours:` | FR1.1 to FR1.3, NFR7 |
| rate-table.test.mjs | `hoursTable`: fallback chain, `from default`, scope without an entry, scope with only `default`, all-zero scope, several scopes, order of `STAGES`, counts computed | FR5.1, FR5.3, FR5.4 |
| explain.test.mjs | regression `FR3`: definition, formula and example from the data; the first stage with hours above 0 is picked; no example when no stage has hours; marks explained | FR3, FR3.1, FR3.2, FR3.3 |
| explain.test.mjs | regression `FR5`: the table in text and page, used levels marked, source in the caption, 40-character scope name keeps every line at most 100 characters | FR5, FR5.2, NFR3 |
| explain.test.mjs | regression `FR6`: each step present; the JSON example is accepted by `parseRates` | FR6, FR6.1 to FR6.5 |
| explain.test.mjs | regression `FR8`: report text and page, combine text and page, dashboard `explanationHtml` carry the block; export and an empty combine do not | FR8, FR2 |
| explain.test.mjs | hostile scope and stage names are escaped; same input gives identical bytes; heading order | NFR1, NFR2, NFR4 |
| actions.test.mjs | `runReport`, `runCombine`, `runDashboard` output holds the table and the steps; `combine` says the rates are those of the machine running it | FR5.5, FR8 |
| dashboard/test/model.test.mjs | `savedFigure`, `byHandLine`, tile and heading words | FR1.4 |
| dashboard.test.mjs (existing, unchanged) | bundle files exist, no eval and no external resource | NFR5 |

## Expected coverage

No line-coverage floor applies to the bugfix scope; none is configured or reported.

## Mocking and test data

- Project and Kiro sessions folders are created in a temporary directory per test and removed after it.
- Rates fixtures are inline JSON strings passed to `parseRates`/`loadRates` through a temporary rates file.
- The dashboard components are not rendered in a test; their words live in `model.js` and `explanationHtml`, which are tested directly.

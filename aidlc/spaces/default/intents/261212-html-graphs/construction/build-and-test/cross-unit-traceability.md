# Cross-Unit Traceability: graphs on the HTML pages

**Verdict: PASS.** All 33 IDs are covered and none are uncovered or handed off. Source: `aidlc engine sensor-traceability --stage build-and-test`.

This is zero-Unit express work: every ID is owned by the stage-level Code Generation.

| ID | Covered | Owning stage | Target file | Test evidence |
|---|---|---|---|---|
| FR1.1 | yes | code-generation | `src/intents.mjs` | `html.test.mjs` report page test |
| FR1.2 | yes | code-generation | `src/actions.mjs` | `html.test.mjs` combine page test |
| FR1.3 | yes | code-generation | `src/intents.mjs` | `html.test.mjs` report page test |
| FR1.4 | yes | code-generation | `test/html.test.mjs` | `html.test.mjs` report and combine tests |
| FR2.1 to FR2.4 | yes | code-generation | `src/intents.mjs` | `html.test.mjs`, `charts.test.mjs` (scale, negative values) |
| FR2.5 | yes | code-generation | `src/charts.mjs` | `charts.test.mjs` timeline test |
| FR3.1 to FR3.3 | yes | code-generation | `src/actions.mjs` | `html.test.mjs` combine page test |
| FR4.1 to FR4.6 | yes | code-generation | `src/charts.mjs` | `charts.test.mjs`; the legend script was run in Node with a fake DOM, not a browser |
| FR5.1, FR5.2 | yes | code-generation | `src/charts.mjs` | `charts.test.mjs` accessibility test |
| FR5.3 | yes | code-generation | `src/intents.mjs` | `html.test.mjs` report page test |
| FR6.1 | yes | code-generation | `src/charts.mjs` | `charts.test.mjs` determinism test, `html.test.mjs` same bytes twice |
| FR6.2, FR6.3 | yes | code-generation | `src/intents.mjs` | `html.test.mjs` report page test |
| FR7.1 | yes | code-generation | `README.md` | `html.test.mjs` FR7.1 docs test (added in this stage) |
| FR7.2 | yes | code-generation | `SKILL.md` (recorded target); the version itself is in `package.json` | `cli.test.mjs` version assertion 1.9.0 |
| NFR1 | yes | code-generation | `test/charts.test.mjs` | live text diff against 1.8.0: identical |
| NFR2 | yes | code-generation | `src/charts.mjs` | determinism tests and live `cmp` |
| NFR3 | yes | code-generation | `test/html.test.mjs` | page scan: no outside reference |
| NFR4 | yes | code-generation | `test/charts.test.mjs` | every FR group has at least one test |
| NFR5 | yes | code-generation | `src/charts.mjs` | `npm pack`: no dependencies |
| NFR6 | yes | code-generation | `test/charts.test.mjs` | live check: 0.23 s, 118 kB |
| NFR7 | yes | code-generation | `src/charts.mjs` | `charts.test.mjs` script-content test |

## Finding

The recorded target for FR7.2 is `SKILL.md`, but the version bump that FR7.2 asks for is in `package.json`, and `cli.test.mjs` checks it. The coverage holds, and only the recorded target name is imprecise.

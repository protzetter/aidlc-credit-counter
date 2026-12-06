# Cross-Unit Traceability

Verdict: PASS. Zero-Unit scope; no uncovered requirement or NFR (`aidlc engine sensor-traceability --stage build-and-test` returns `pass: true`, `uncovered: []`).

| ID | Owning stage / Unit | Target file |
|---|---|---|
| FR1.1 to FR1.3 | code-generation (no Unit) | `aidlc-stage-credits/test/actions.test.mjs` |
| FR1.4 | code-generation | `aidlc-stage-credits/src/intents.mjs` |
| FR2.1 to FR2.3 | code-generation | `aidlc-stage-credits/test/actions.test.mjs` |
| FR3.1 | code-generation | `aidlc-stage-credits/test/hours.test.mjs` |
| FR3.2 | code-generation | `aidlc-stage-credits/README.md` |
| FR3.3 | code-generation | `aidlc-stage-credits/package.json` |
| NFR1 to NFR3 | code-generation | `aidlc-stage-credits/test/actions.test.mjs` |
| NFR4 | code-generation | `aidlc-stage-credits/package.json` |

Uncovered: none. See `test-results.md` for the findings that the requirements did not cover.

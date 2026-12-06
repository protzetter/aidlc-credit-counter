# Cross-Unit Traceability

Verdict: PASS. Zero-Unit scope; no uncovered requirement or NFR (`aidlc engine sensor-traceability --stage build-and-test` returns `pass: true`, `uncovered: []`).

| ID | Owning stage / Unit | Target file |
|---|---|---|
| FR1.1 to FR1.3 | code-generation (no Unit) | `aidlc-stage-credits/test/actions.test.mjs` |
| FR1.4 | code-generation | `aidlc-stage-credits/test/cli.test.mjs` |
| FR2.1 | code-generation | `aidlc-stage-credits/test/artifacts.test.mjs` |
| FR2.2 | code-generation | `aidlc-stage-credits/test/actions.test.mjs` |
| FR2.3 | code-generation | `aidlc-stage-credits/test/assistant.test.mjs` |
| FR3.1 to FR3.3 | code-generation | `aidlc-stage-credits/test/assistant.test.mjs` |
| FR3.4, FR3.5 | code-generation | `aidlc-stage-credits/test/adjust.test.mjs` |
| FR4.1 to FR4.3 | code-generation | `aidlc-stage-credits/test/actions.test.mjs` |
| FR5.1, FR5.2 | code-generation | `aidlc-stage-credits/test/adjust.test.mjs` |
| FR5.3 | code-generation | `aidlc-stage-credits/test/actions.test.mjs` |
| FR6.1 | code-generation | `aidlc-stage-credits/test/actions.test.mjs` |
| FR6.2 | code-generation | `aidlc-stage-credits/src/actions.mjs` |
| FR7.1 | code-generation | `aidlc-stage-credits/README.md` |
| FR7.2 | code-generation | `aidlc-stage-credits/package.json` |
| NFR1 | code-generation | `aidlc-stage-credits/test/actions.test.mjs` |
| NFR2 | code-generation | `aidlc-stage-credits/test/adjust.test.mjs` |
| NFR3 | code-generation | `aidlc-stage-credits/test/assistant.test.mjs` |
| NFR4 | code-generation | `aidlc-stage-credits/package.json` |
| NFR5 | code-generation | `aidlc-stage-credits/test/actions.test.mjs` |
| NFR6 | code-generation | `aidlc-stage-credits/test/assistant.test.mjs` |

Uncovered: none. See `test-results.md` for the findings that the requirements did not cover.

# Cross-Unit Traceability

Verdict: PASS. Zero-Unit scope; no uncovered requirement or NFR (`aidlc engine sensor-traceability --stage build-and-test` returns `pass: true`, `uncovered: []`).

| ID | Owning stage / Unit | Target file |
|---|---|---|
| FR1.1 to FR1.4 | code-generation (no Unit) | `aidlc-stage-credits/test/cocomo.test.mjs` |
| FR2.1, FR2.2 | code-generation | `aidlc-stage-credits/test/cocomo.test.mjs` |
| FR2.3, FR2.4 | code-generation | `aidlc-stage-credits/test/hours.test.mjs` |
| FR3.1 to FR3.5 | code-generation | `aidlc-stage-credits/test/cocomo.test.mjs` |
| FR4.1 to FR4.4 | code-generation | `aidlc-stage-credits/test/actions.test.mjs` |
| FR5.1 to FR5.4 | code-generation | `aidlc-stage-credits/test/exportfile.test.mjs` |
| FR6.1, FR6.2 | code-generation | `aidlc-stage-credits/test/actions.test.mjs` |
| FR7.1 | code-generation | `aidlc-stage-credits/README.md` |
| FR7.2 | code-generation | `aidlc-stage-credits/package.json` |
| NFR1 | code-generation | `aidlc-stage-credits/test/actions.test.mjs` |
| NFR2, NFR3 | code-generation | `aidlc-stage-credits/test/cocomo.test.mjs` |
| NFR4 | code-generation | `aidlc-stage-credits/package.json` |
| NFR5 | code-generation | `aidlc-stage-credits/test/exportfile.test.mjs` |
| NFR6 | code-generation | `aidlc-stage-credits/test/cocomo.test.mjs` |

Uncovered: none. See `test-results.md` for the findings that the requirements did not cover.

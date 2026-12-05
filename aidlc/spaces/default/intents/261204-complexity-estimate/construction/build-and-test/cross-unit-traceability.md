# Cross-Unit Traceability

Verdict: PASS. Zero-Unit scope; no uncovered requirement or NFR (`aidlc engine sensor-traceability --stage build-and-test`).

| ID | Owning stage / Unit | Target file |
|---|---|---|
| FR1.1 to FR1.4 | code-generation (no Unit) | `aidlc-stage-credits/test/complexity.test.mjs` |
| FR2.1 to FR2.6 | code-generation | `aidlc-stage-credits/test/hours.test.mjs` |
| FR3.1 to FR3.3 | code-generation | `aidlc-stage-credits/test/hours.test.mjs` |
| FR4.1 to FR4.3 | code-generation | `aidlc-stage-credits/test/exportfile.test.mjs` |
| FR4.4 | code-generation | `aidlc-stage-credits/test/hours.test.mjs` |
| FR5.1 to FR5.3 | code-generation | `aidlc-stage-credits/test/hours.test.mjs` |
| FR6.1 | code-generation | `aidlc-stage-credits/README.md` |
| FR6.2 | code-generation | `aidlc-stage-credits/test/cli.test.mjs` |
| NFR1 | code-generation | `aidlc-stage-credits/test/figures.test.mjs` |
| NFR2 | code-generation | `aidlc-stage-credits/test/hours.test.mjs` |
| NFR3 | code-generation | `aidlc-stage-credits/test/complexity.test.mjs` |
| NFR4 | code-generation | `aidlc-stage-credits/package.json` |
| NFR5 | code-generation | `aidlc-stage-credits/test/exportfile.test.mjs` |

Uncovered: none. See `test-results.md` for the findings that the requirements did not cover.

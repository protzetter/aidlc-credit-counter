# Cross-Unit Traceability

Verdict: PASS. Zero-Unit scope; no uncovered requirement or NFR (`aidlc engine sensor-traceability --stage build-and-test`).

| ID | Owning stage / Unit | Target file |
|---|---|---|
| FR1.1, FR1.2 | code-generation (no Unit) | `aidlc-stage-credits/src/rates.mjs` |
| FR1.3, FR1.4, FR1.5 | code-generation | `aidlc-stage-credits/test/hours.test.mjs` |
| FR2.1 | code-generation | `aidlc-stage-credits/src/project.mjs` |
| FR2.2, FR2.3, FR2.4 | code-generation | `aidlc-stage-credits/test/hours.test.mjs` |
| FR3.1 | code-generation | `aidlc-stage-credits/src/intents.mjs` |
| FR3.2 to FR3.5 | code-generation | `aidlc-stage-credits/test/hours.test.mjs` |
| FR4.1 | code-generation | `aidlc-stage-credits/src/exportfile.mjs` |
| FR4.2, FR4.4 | code-generation | `aidlc-stage-credits/test/hours.test.mjs` |
| FR4.3 | code-generation | `aidlc-stage-credits/test/exportfile.test.mjs` |
| FR5.1 | code-generation | `aidlc-stage-credits/src/actions.mjs` |
| FR5.2 to FR5.4 | code-generation | `aidlc-stage-credits/test/hours.test.mjs` |
| FR6.1 | code-generation | `aidlc-stage-credits/src/cli.mjs` |
| FR6.2 | code-generation | `aidlc-stage-credits/package.json` |
| NFR1, NFR2, NFR3 | code-generation | `aidlc-stage-credits/test/hours.test.mjs` |
| NFR4 | code-generation | `aidlc-stage-credits/package.json` |
| NFR5 | code-generation | `aidlc-stage-credits/src/rates.mjs` |

Uncovered: none. See `test-results.md` for the behaviour findings (skipped and open stages) that the requirements did not cover.

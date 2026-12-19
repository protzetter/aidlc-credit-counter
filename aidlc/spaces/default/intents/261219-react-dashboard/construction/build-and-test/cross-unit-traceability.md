# Cross-Unit Traceability

Verdict: pass. Source: `aidlc engine sensor-traceability --stage build-and-test`. This work has no Units (express scope), so every ID is built by the one Code Generation pass. Uncovered IDs: none. Handed-off IDs: none.

| ID | Owning stage | Target file | Covered |
|---|---|---|---|
| FR1.1 | code-generation | `aidlc-stage-credits/test/dashboard-command.test.mjs` | yes |
| FR1.2 | code-generation | `aidlc-stage-credits/test/dashboard-command.test.mjs` | yes |
| FR1.3 | code-generation | `aidlc-stage-credits/test/dashboard-command.test.mjs` | yes |
| FR2.1 | code-generation | `aidlc-stage-credits/test/dashboard.test.mjs` | yes |
| FR2.2 | code-generation | `aidlc-stage-credits/dashboard/test/model.test.mjs` | yes |
| FR3.1 | code-generation | `aidlc-stage-credits/test/progress.test.mjs` | yes |
| FR3.2 | code-generation | `aidlc-stage-credits/test/progress.test.mjs` | yes |
| FR3.3 | code-generation | `aidlc-stage-credits/test/progress.test.mjs` | yes |
| FR4.1 | code-generation | `aidlc-stage-credits/test/dashboard.test.mjs` | yes |
| FR4.2 | code-generation | `aidlc-stage-credits/dashboard/test/model.test.mjs` | yes |
| FR5 | code-generation | `aidlc-stage-credits/dashboard/src/Explanation.jsx` | yes |
| FR6 | code-generation | `aidlc-stage-credits/test/dashboard.test.mjs` | yes |
| FR7 | code-generation | `aidlc-stage-credits/test/dashboard.test.mjs` | yes |
| NFR1 | code-generation | `aidlc-stage-credits/test/dashboard.test.mjs` | yes |
| NFR2 | code-generation | `aidlc-stage-credits/test/dashboard.test.mjs` | yes |
| NFR3 | code-generation | `aidlc-stage-credits/dashboard/src/styles.css` | yes (built; checked by you in a browser) |
| NFR4 | code-generation | `aidlc-stage-credits/dashboard/src/styles.css` | yes (built; checked by you in a browser) |
| NFR5 | code-generation | `aidlc-stage-credits/src/dashboard.mjs` | yes (size and run time measured in Node) |
| NFR6 | code-generation | `aidlc-stage-credits/test/dashboard.test.mjs` | yes |
| NFR7 | code-generation | `aidlc-stage-credits/test/dashboard.test.mjs` | yes |
| NFR8 | code-generation | `aidlc-stage-credits/test/progress.test.mjs` | yes |
| NFR9 | code-generation | `aidlc-stage-credits/README.md` | yes |

Browser behavior (NFR3, NFR4 and the render-time part of NFR5) was checked in Node only (components rendered to strings), not in a real browser engine.

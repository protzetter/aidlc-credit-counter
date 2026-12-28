# Cross-Unit Traceability

Verdict: pass. Source: `aidlc engine sensor-traceability --stage build-and-test`. This work has no Units (bugfix scope), so every ID is built by the one Code Generation pass. Uncovered IDs: none. Handed-off IDs: none. 30 IDs covered (parents such as FR3, FR5, FR6 and FR8 are traced through their sub-IDs).

| ID | Owning stage | Target file | Covered |
|---|---|---|---|
| FR1.1 | code-generation | `aidlc-stage-credits/test/explain.test.mjs` | yes |
| FR1.2 | code-generation | `aidlc-stage-credits/test/hours.test.mjs` | yes |
| FR1.3 | code-generation | `aidlc-stage-credits/test/charts.test.mjs` | yes |
| FR1.4 | code-generation | `aidlc-stage-credits/dashboard/test/model.test.mjs` | yes |
| FR1.5 | code-generation | `aidlc-stage-credits/test/html.test.mjs` | yes |
| FR1.6 | code-generation | `aidlc-stage-credits/test/explain.test.mjs` | yes |
| FR2 | code-generation | `aidlc-stage-credits/test/explain.test.mjs` | yes |
| FR3.1, FR3.2, FR3.3 | code-generation | `aidlc-stage-credits/test/explain.test.mjs` | yes |
| FR4 | code-generation | `aidlc-stage-credits/test/explain.test.mjs` | yes |
| FR5.1, FR5.3, FR5.4 | code-generation | `aidlc-stage-credits/test/rate-table.test.mjs` | yes |
| FR5.2 | code-generation | `aidlc-stage-credits/test/explain.test.mjs` | yes |
| FR5.5 | code-generation | `aidlc-stage-credits/test/actions.test.mjs` | yes |
| FR6.1 to FR6.5 | code-generation | `aidlc-stage-credits/test/explain.test.mjs` | yes |
| FR7 | code-generation | `aidlc-stage-credits/test/explain.test.mjs` | yes |
| FR8.1 | code-generation | `aidlc-stage-credits/dashboard/src/styles.css` (tested in `dashboard/test/frame.test.mjs`) | yes (page scroll at 390 px not confirmed in a real browser) |
| FR9 | code-generation | `docs/estimation_user_manual.md` | yes |
| NFR1 to NFR4 | code-generation | `aidlc-stage-credits/test/explain.test.mjs` | yes |
| NFR5 | code-generation | `aidlc-stage-credits/test/dashboard.test.mjs` | yes |
| NFR6 | code-generation | `aidlc-stage-credits/test/cli.test.mjs` | yes |
| NFR7 | code-generation | `aidlc-stage-credits/test/actions.test.mjs` | yes |

Browser behavior (the 390 px layout of the table frame) was checked with the Impeccable screenshot tool and the CSS rule test, not in a confirmed real browser engine.

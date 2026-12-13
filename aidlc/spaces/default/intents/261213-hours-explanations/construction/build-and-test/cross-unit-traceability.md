# Cross-Unit Traceability: hours explanation

**Verdict: PASS.** All 33 IDs are covered and none are uncovered or handed off. Source: `aidlc engine sensor-traceability --stage build-and-test`.

This is zero-Unit express work: every ID is owned by the stage-level Code Generation.

| ID | Covered | Owning stage | Target file | Evidence |
|---|---|---|---|---|
| FR1.1, FR1.2, FR1.3, FR1.5 | yes | code-generation | `src/actions.mjs` | tests in `actions.test.mjs` and `explain.test.mjs`; live prefix checks for `report` and `combine`; one page section each |
| FR1.4 | yes | code-generation | `test/actions.test.mjs` | export test; live `export` stdout identical, no block |
| FR2.1 to FR2.8 | yes | code-generation | `src/explain.mjs` | `explain.test.mjs` definition tests; live blocks read |
| FR3.1, FR3.3, FR3.5 | yes | code-generation | `src/rates.mjs` | `loadRates` kind tests; live block names the project's rates file and the adjustments file |
| FR3.2, FR3.4 | yes | code-generation | `src/explain.mjs` | limits and COCOMO settings tests; live block |
| FR4.1, FR4.3 | yes | code-generation | `src/actions.mjs` | per-intent tests; live sum of figures 5097.54 h against TOTAL 5097.55 h (rounding) |
| FR4.2 | yes | code-generation | `src/explain.mjs` | combine row tests; live block has one line per intent and person |
| FR5.1 to FR5.4 | yes | code-generation | `src/explain.mjs` | determinism, no path, escaping, structure and number-format tests; live checks |
| FR6.1, FR6.2 | yes | code-generation | `README.md`, `SKILL.md` | docs sections updated (the root `README.md` too) |
| FR6.3 | yes | code-generation | `package.json` | `cli.test.mjs` version 1.10.0; `npm pack` 1.10.0 |
| NFR1 | yes | code-generation | `test/explain.test.mjs` | live prefix checks against 1.9.0 |
| NFR2 | yes | code-generation | `src/explain.mjs` | identical outputs over two runs |
| NFR3 | yes | code-generation | `test/explain.test.mjs` | 204 of 204 pass |
| NFR4 | yes | code-generation | `package.json` | no dependencies; `engines.node >=22` |
| NFR5 | yes | code-generation | `src/explain.mjs` | 39 lines for 13 intents; two long-name rows over 100 characters, which NFR5 allows |

No uncovered elements.

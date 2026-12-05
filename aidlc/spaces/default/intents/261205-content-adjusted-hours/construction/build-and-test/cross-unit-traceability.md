# Cross-Unit Traceability: content-adjusted manual hours

**Verdict: PASS.** All 29 requirement IDs are built. None are uncovered, none were handed off. Zero-Unit work: every ID is built in the one Code Generation pass.

| ID | Covered | Owning stage | Target file |
|----|---------|--------------|-------------|
| FR1.1 | Yes | code-generation | aidlc-stage-credits/src/intents.mjs |
| FR1.2 | Yes | code-generation | aidlc-stage-credits/src/adjust.mjs |
| FR2.1 | Yes | code-generation | aidlc-stage-credits/src/project.mjs |
| FR2.2 | Yes | code-generation | aidlc-stage-credits/src/adjust.mjs |
| FR2.3 | Yes | code-generation | aidlc-stage-credits/src/adjust.mjs |
| FR2.4 | Yes | code-generation | aidlc-stage-credits/src/adjust.mjs |
| FR2.5 | Yes | code-generation | aidlc-stage-credits/src/adjust.mjs |
| FR2.6 | Yes | code-generation | aidlc-stage-credits/src/adjust.mjs |
| FR3.1 | Yes | code-generation | aidlc-stage-credits/src/adjust.mjs |
| FR3.2 | Yes | code-generation | aidlc-stage-credits/src/intents.mjs |
| FR3.3 | Yes | code-generation | aidlc-stage-credits/src/cli.mjs |
| FR4.1 | Yes | code-generation | aidlc-stage-credits/src/actions.mjs |
| FR4.2 | Yes | code-generation | aidlc-stage-credits/src/project.mjs |
| FR4.3 | Yes | code-generation | aidlc-stage-credits/src/project.mjs |
| FR4.4 | Yes | code-generation | aidlc-stage-credits/src/actions.mjs |
| FR4.5 | Yes | code-generation | aidlc-stage-credits/SKILL.md |
| FR5.1 | Yes | code-generation | aidlc-stage-credits/src/intents.mjs |
| FR5.2 | Yes | code-generation | aidlc-stage-credits/src/intents.mjs |
| FR5.3 | Yes | code-generation | aidlc-stage-credits/src/actions.mjs |
| FR6.1 | Yes | code-generation | aidlc-stage-credits/src/exportfile.mjs |
| FR6.2 | Yes | code-generation | aidlc-stage-credits/src/actions.mjs |
| FR6.3 | Yes | code-generation | aidlc-stage-credits/src/actions.mjs |
| FR6.4 | Yes | code-generation | aidlc-stage-credits/src/exportfile.mjs |
| FR7.1 | Yes | code-generation | aidlc-stage-credits/test/hours.test.mjs |
| NFR1 | Yes | code-generation | aidlc-stage-credits/test/exportfile.test.mjs |
| NFR2 | Yes | code-generation | aidlc-stage-credits/test/artifacts.test.mjs |
| NFR3 | Yes | code-generation | aidlc-stage-credits/test/exportfile.test.mjs |
| NFR4 | Yes | code-generation | aidlc-stage-credits/test/artifacts.test.mjs |
| NFR5 | Yes | code-generation | aidlc-stage-credits/test/actions.test.mjs |

Uncovered elements: none.

Note on FR5.3: it is built as adjusted figures on the export screen's `Hours (estimate)` line, not as table columns (Code Generation plan, Assumptions).

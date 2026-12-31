# Cross-Unit Traceability

This plan has no Units, so the table covers the whole change as one piece of work. It comes from `aidlc engine sensor-traceability --stage build-and-test` (pass: true, no uncovered ID), with the design rule for each requirement from `functional-design/traceability.json`.

**Verdict: pass.** Every requirement is built or has a target file; none is uncovered, handed off or deferred.

| ID | Owning stage | Rule (design) | Target file (workspace-relative) |
|----|--------------|---------------|-----------------------------------|
| FR1.1 | code-generation | BR1.1 | aidlc-stage-credits/src/usage.mjs |
| FR1.2 | code-generation | BR1.2 | aidlc-stage-credits/src/project.mjs |
| FR1.3 | code-generation | BR1.3 | aidlc-stage-credits/src/claude.mjs |
| FR1.4 | code-generation | BR1.4 | aidlc-stage-credits/src/intents.mjs |
| FR1.5 | code-generation | BR1.5 | aidlc-stage-credits/src/claude.mjs |
| FR1.6 | code-generation | BR1.6 | aidlc-stage-credits/src/claude.mjs |
| FR2.1 | code-generation | BR2.1 | aidlc-stage-credits/src/prices.mjs |
| FR2.2 | code-generation | BR2.2 | aidlc-stage-credits/src/prices.mjs |
| FR2.3 | code-generation | BR2.3, BR3.9 | aidlc-stage-credits/src/prices.mjs |
| FR2.4 | code-generation | BR2.4 | aidlc-stage-credits/src/prices.mjs |
| FR2.5 | code-generation | BR2.1 | aidlc-stage-credits/src/prices.mjs |
| FR3.1 | code-generation | BR3.1 | aidlc-stage-credits/src/intents.mjs |
| FR3.2 | code-generation | BR3.2 | aidlc-stage-credits/src/intents.mjs |
| FR3.3 | code-generation | BR3.3 | aidlc-stage-credits/src/intents.mjs |
| FR3.4 | code-generation | BR3.4, BR3.8 | aidlc-stage-credits/src/usage.mjs |
| FR3.5 | code-generation | BR3.5 | aidlc-stage-credits/src/intents.mjs |
| FR3.6 | code-generation | BR3.6 | aidlc-stage-credits/src/intents.mjs |
| FR3.7 | code-generation | BR3.7 | aidlc-stage-credits/src/usage.mjs |
| FR4.1 | code-generation | BR4.1 | aidlc-stage-credits/src/exportfile.mjs |
| FR4.2 | code-generation | BR4.2 | aidlc-stage-credits/src/exportfile.mjs |
| FR4.3 | code-generation | BR4.3 | aidlc-stage-credits/src/actions.mjs |
| FR4.4 | code-generation | BR4.1 | aidlc-stage-credits/src/exportfile.mjs |
| FR5.1 | code-generation | BR5.1 | aidlc-stage-credits/src/dashboard.mjs |
| FR5.2 | code-generation | BR5.2 | aidlc-stage-credits/src/labels.mjs |
| FR5.3 | code-generation | BR5.3 | aidlc-stage-credits/src/explain.mjs |
| FR5.4 | code-generation | BR5.1 | aidlc-stage-credits/dashboard/src/IntentDetail.jsx |
| FR6.1 | code-generation | BR6.1 | aidlc-stage-credits/src/claude.mjs |
| FR6.2 | code-generation | BR6.1 | aidlc-stage-credits/src/changes.mjs |
| NFR1 | code-generation | none (non-functional) | aidlc-stage-credits/test/claude-usage.test.mjs |
| NFR2 | code-generation | none | aidlc-stage-credits/package.json |
| NFR3 | code-generation | none | aidlc-stage-credits/test/figures.test.mjs |
| NFR4 | code-generation | none | aidlc-stage-credits/test/actions.test.mjs |
| NFR5 | code-generation | none | aidlc-stage-credits/src/usage.mjs |
| NFR6 | code-generation | BR7.1 | aidlc-stage-credits/test/usage.test.mjs |

Uncovered elements: none. Handed-off elements: none.

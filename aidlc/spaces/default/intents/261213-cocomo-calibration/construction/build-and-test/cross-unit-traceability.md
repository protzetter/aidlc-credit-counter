# Cross-Unit Traceability: COCOMO calibration

**Verdict: PASS.** All 28 IDs are covered and none are uncovered or handed off. Source: `aidlc engine sensor-traceability --stage build-and-test`.

This is zero-Unit express work: every ID is owned by the stage-level Code Generation.

| ID | Covered | Owning stage | Target file | Evidence |
|---|---|---|---|---|
| FR1.1, FR1.2, FR1.4, FR1.5 | yes | code-generation | `src/cocomo.mjs` | `cocomo.test.mjs` settings tests; live invalid-factor check |
| FR1.3, FR4.1, FR4.4 | yes | code-generation | `src/intents.mjs` | `calibrate.test.mjs`; live TOTAL row after calibration; headline unchanged |
| FR2.1 to FR2.4 | yes | code-generation | `src/cocomo.mjs`, `src/changes.mjs` | net-lines tests; live `net` calibration |
| FR3.1 to FR3.7 | yes | code-generation | `src/actions.mjs` | `calibrate.test.mjs` (12 tests); live preview, `--yes`, rerun and keys checks |
| FR4.2, FR4.3 | yes | code-generation | `src/explain.mjs` | explanation tests; live settings and per-intent rows. FR4.2's "not calibrated" line appears only once a setting exists (decision at the Code Generation gate) |
| FR5.1, FR5.2 | yes | code-generation | `README.md`, `SKILL.md` | docs updated, including the `calibrate --yes` rule |
| FR5.3, NFR4 | yes | code-generation | `package.json` | 1.11.0; no dependencies |
| NFR1 | yes | code-generation | `test/calibrate.test.mjs` | live text identical to 1.10.0 for `report` and `combine` |
| NFR2 | yes | code-generation | `test/calibrate.test.mjs` | rerun gives the same factors |
| NFR3 | yes | code-generation | `test/calibrate.test.mjs` | 224 of 224 pass |
| NFR5 | yes | code-generation | `test/calibrate.test.mjs` | the preview writes nothing; the person's rates file is unchanged |

No uncovered elements.

# Requirements: Manual-hours estimates and hours saved

## Intent Analysis

The credit report says what a stage cost in Kiro credits. It does not say what that work would have cost a person by hand. This intent adds a configurable estimate of manual hours per stage and intent scope, and makes **hours saved** the headline number of the report, the export file and the combined team report.

Type: enhancement of an existing package (`aidlc-stage-credits`, brownfield). Scope: report, export, combine, the CLI and a new rates file. Complexity: standard.

## Functional Requirements

### FR1 Rates file and built-in defaults
- FR1.1 The tool shall read manual-hours rates from `aidlc/stage-credits-rates.json` in the project, when it exists.
- FR1.2 The file shall have one entry per scope: `{ "<scope>": { "default": <hours>, "stages": { "<stage-slug>": <hours> } } }`. A stage not listed under `stages` takes the scope's `default`.
- FR1.3 Built-in defaults shall exist for the scopes `poc`, `refactor` and `express`, with an hours value for every stage in the AI-DLC stage graph (the 33 stages from `workspace-scaffold` to `feedback-optimization`; proposed values in Appendix A).
- FR1.4 Built-in defaults shall also include a scope named `default`, with an hours value for every stage, for intents whose scope has no table.
- FR1.5 Hours values shall be numbers of zero or more. A file with a negative, non-numeric or misshapen value shall be refused with a message naming the file, the scope and the stage; the report shall not print figures from it.

### FR2 Resolving the hours for a stage
- FR2.1 The scope of an intent shall be read from its `scope` field in `aidlc/spaces/<space>/intents/intents.json`.
- FR2.2 Layering: the project file `aidlc/stage-credits-rates.json` replaces the built-in defaults when it exists. `--rates-file <path>` replaces the project file and the built-in defaults completely. A file that is not found, not valid JSON or misshapen is refused as in FR1.5.
- FR2.3 For a stage and scope, the hours are: the scope's `stages` value, else the scope's `default`, else the `default` scope's `stages` value, else the `default` scope's `default`, else 0 with the stage marked `no rate`.
- FR2.4 An intent whose `scope` is missing from `intents.json` is treated as scope `default`.

### FR3 Report
- FR3.1 `report` shall show, for each intent, the manual hours, the actual AI-DLC hours and the hours saved, with a subtotal line per intent, and an overall total.
- FR3.2 Hours saved for a stage is manual hours minus the actual elapsed hours of the stage from the audit stage windows (the same windows used for credits). Hours saved for an intent or the total is the sum over its stages. It may be negative; it is shown as computed.
- FR3.3 The overall hours saved shall be the first thing printed, as a headline line above the table, ahead of the credits.
- FR3.4 A stage that used a `no rate` fallback shall be marked in the table, and the headline shall say that the figure leaves out stages without a rate.
- FR3.5 Stages with a window still open end at the audit's last timestamp, the same rule `report` already uses for credits.

### FR4 Export file format v2
- FR4.1 `export` shall write `format_version: 2` files that carry the intent's scope and the actual elapsed hours per stage, in addition to everything v1 carries. Manual hours are not stored (FR5.1).
- FR4.2 The CSV form shall carry the same added fields, with a header row that names them.
- FR4.3 The tool shall still read v1 export files unchanged. A file with a version higher than 2 is still unusable, as BR4.2 requires today.
- FR4.4 `export` shall use the headline and manual-hours rules of FR3 for its screen summary of the exported intent.

### FR5 Combine
- FR5.1 `combine` shall compute manual hours itself from the rates in effect (FR2.2, including `--rates-file`), using the scope stored in each v2 export. Rates travel with the person who runs `combine`, not with the export.
- FR5.2 Hours saved in the combined report is computed from the exports' actual hours and those manual hours (as FR3.2).
- FR5.3 A v1 export has no scope and no actual hours: its hours columns are blank, it is left out of the hours-saved figures, and the report names how many files were left out for that reason.
- FR5.4 Mixed v1 and v2 files in one run shall work: credits for all files, hours only for v2 files. The newest-export-wins rule per (person, intent) is unchanged.

### FR6 Command line and documentation
- FR6.1 `report`, `export` and `combine` shall accept `--rates-file <path>`. `USAGE`, `README.md` and `SKILL.md` shall document it, the rates file, the built-in defaults and the hours-saved definition.
- FR6.2 The package version shall be bumped for the new feature and the new export format.

## Non-Functional Requirements

- NFR1 Backward compatibility: every existing v1 export, and every existing invocation without hours options, shall keep working; credit figures shall be identical to the figures of the current release for the same input.
- NFR2 Determinism: for the same audit records, session records, intents, rates and export files, the output (screen and files) shall be byte-for-byte identical on every run.
- NFR3 Verifiability: each requirement FR1 to FR6 shall have at least one automated test that fails when the requirement is broken, and the existing 56 tests shall stay green, except where the old behaviour is deliberately replaced (format version limit, table layout, package version).
- NFR4 Zero runtime dependencies and Node 22 or later, as today.
- NFR5 Privacy: nothing leaves the machine; the rates file holds hours only, no names or credit data.

## Constraints

- Plain JSON rates file in the project, no new dependency.
- Rates are estimates by the team, not measured data; the report labels hours-saved figures as estimates.

## Assumptions

- A1 [Q3] The built-in default numbers in Appendix A are proposals; the person reviews them at approval of this stage and can change them later in the rates file.
- A2 [Q1, Q6] Because hours saved needs the actual AI-DLC hours and a v1 file does not carry them, the v2 export stores elapsed hours per stage. This is an addition to the scope-only export described in the answer to Q6.
- A3 Actual hours means the elapsed time of the stage window, wall clock, including time the person spent answering questions.
- A4 The initialization stages (`workspace-scaffold`, `workspace-detection`, `state-init`) are framework bootstrap with no manual equivalent: their default is 0 hours, not `no rate`.

## Out of Scope

- Cost in money (hourly rates in currency).
- Editing rates from the tool itself (the file is edited by hand).
- Per-person rates; one rate set applies to a report.
- Changing how credits are attributed or counted.
- Pushing, tagging or publishing the release (the person does that).

## Open Questions

- None blocking. A2 and the figures in Appendix A need the person's confirmation at approval.

## Appendix A: Proposed built-in defaults (hours)

Columns: express / poc / refactor / default. Where a scope has no per-stage exception, its `default` value is shown in the closing line.

| Stage | express | poc | refactor | default |
|---|---|---|---|---|
| workspace-scaffold | 0 | 0 | 0 | 0 |
| workspace-detection | 0 | 0 | 0 | 0 |
| state-init | 0 | 0 | 0 | 0 |
| intent-capture | 1 | 1 | 1 | 2 |
| market-research | 2 | 1 | 2 | 4 |
| feasibility | 2 | 1 | 2 | 4 |
| scope-definition | 1 | 1 | 2 | 3 |
| team-formation | 0.5 | 0.5 | 1 | 1 |
| rough-mockups | 2 | 1 | 2 | 4 |
| approval-handoff | 0.5 | 0.5 | 0.5 | 1 |
| reverse-engineering | 4 | 2 | 6 | 6 |
| practices-discovery | 2 | 1 | 2 | 3 |
| requirements-analysis | 4 | 2 | 4 | 8 |
| user-stories | 3 | 1.5 | 3 | 6 |
| refined-mockups | 4 | 2 | 4 | 8 |
| domain-design | 4 | 2 | 4 | 8 |
| units-generation | 2 | 1 | 2 | 4 |
| contract-design | 3 | 1.5 | 3 | 6 |
| delivery-planning | 2 | 1 | 2 | 4 |
| functional-design | 4 | 2 | 4 | 8 |
| nfr-requirements | 2 | 1 | 2 | 4 |
| nfr-design | 2 | 1 | 2 | 4 |
| infrastructure-design | 3 | 1.5 | 3 | 6 |
| code-generation | 16 | 8 | 16 | 24 |
| build-and-test | 6 | 3 | 6 | 10 |
| ci-pipeline | 4 | 2 | 4 | 6 |
| deployment-pipeline | 4 | 2 | 4 | 6 |
| environment-provisioning | 4 | 2 | 4 | 8 |
| deployment-execution | 2 | 1 | 2 | 4 |
| observability-setup | 4 | 2 | 4 | 8 |
| incident-response | 3 | 1.5 | 3 | 6 |
| performance-validation | 4 | 2 | 4 | 8 |
| feedback-optimization | 2 | 1 | 2 | 4 |

Scope `default` value for any stage not listed above (a stage added later): express 3, poc 1.5, refactor 3, default 6.

## Sources

- [desc] Initial description: the intent statement (new intent: configurable manual-hours estimates, hours-saved headline, rates file, `--rates-file`, v2 export, mixed v1/v2 combine).
- [Q1] Hours saved = manual estimate minus actual AI-DLC elapsed time.
- [Q2] Rates file layout: per scope, a default plus per-stage overrides.
- [Q3] Built-in defaults proposed by the analyst, reviewed at approval.
- [Q4] Fallback to a `default` scope; built-in defaults cover all stages (the person's clarification).
- [Q5] `--rates-file` replaces the project file and the built-in defaults.
- [Q6] Combine computes manual hours from its own rates; v2 export stores the scope.
- [assumption] A2, A3, A4 above.

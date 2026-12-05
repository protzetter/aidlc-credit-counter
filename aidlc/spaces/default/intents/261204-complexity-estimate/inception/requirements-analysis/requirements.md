# Requirements: Complexity-based manual-hours estimate

## Intent Analysis

The report already estimates what a stage would cost by hand without AI-DLC, but only from the intent's scope and the stage (`aidlc-stage-credits` 1.3.0). Two intents of the same scope get the same manual hours however big they were. This intent makes the estimate depend on the **complexity** of each intent, measured by the tool itself from the intent's AI-DLC record, so a larger intent shows more manual hours and a smaller one fewer.

Type: enhancement of an existing package (brownfield). Scope: rates file, hours resolution, report, export (format v3) and combine. Complexity: standard.

## Functional Requirements

### FR1 Measuring complexity
- FR1.1 The tool shall work out the complexity of each intent itself. No flag, file entry or field is used to set it.
- FR1.2 The complexity points of an intent are: the number of stages with a window in its audit, not counting the three bootstrap stages (`workspace-scaffold`, `workspace-detection`, `state-init`), plus the number of requirement IDs listed in the intent's `inception/requirements-analysis/traceability.json`.
- FR1.3 The level follows from the points: `small` up to 20, `medium` 21 to 45, `large` 46 or more. The rates file can replace these limits (FR2.1).
- FR1.4 An intent without a `traceability.json`, or with an unreadable one or one with no IDs, has **no complexity**. It is not given a level.

### FR2 Hours per level
- FR2.1 In the rates file, a scope entry may carry an optional `levels` object: `{ "<scope>": { "default": <hours>, "stages": {...}, "levels": { "small": { "default": <hours>, "stages": {...} }, "large": {...} } } }`. A scope's own `default` and `stages` are its `medium` level and keep today's figures. A top-level optional `complexity` object may carry `{ "small_max": <points>, "medium_max": <points> }` to replace the limits of FR1.3.
- FR2.2 Built-in defaults shall have `small` and `large` tables for the scopes `poc`, `refactor`, `express` and `default`, with an hours value for every stage in the stage graph (the proposed rule is in Appendix A).
- FR2.3 For a stage, scope and level, the hours are: the level's `stages` value, else the level's `default`, else the medium chain of the current release (scope `stages`, scope `default`, `default` scope `stages`, `default` scope `default`, else 0 with the stage marked `no rate`).
- FR2.4 For an intent with no complexity (FR1.4) the hours are the medium chain, and the intent is marked `no complexity`.
- FR2.5 `--rates-file <path>` replaces the project file and the built-in defaults completely, as today. A level table missing from it falls back to the medium chain (FR2.3).
- FR2.6 A rates file with a negative, non-numeric or misshapen value, an unknown level name, or limits that are not numbers in increasing order shall be refused with a message naming the file, the scope, the level and the stage. The report shall not print figures from it.

### FR3 Report
- FR3.1 `report` shall show the complexity level of each intent beside its name, or `no complexity` for an intent without one.
- FR3.2 Manual hours, hours saved and the subtotals shall use the hours of the intent's level (FR2.3). Hours saved keeps the definition of the current release (manual hours minus actual elapsed hours, may be negative).
- FR3.3 The headline shall say how many intents had no complexity and that their manual hours are the unscaled medium figures.

### FR4 Export file format v3
- FR4.1 `export` shall write `format_version: 3` files that carry the intent's complexity level (empty for no complexity), in addition to everything v2 carries.
- FR4.2 The CSV form shall carry the same added field, with a header row that names it.
- FR4.3 The tool shall still read v1 and v2 export files unchanged. A file with a version higher than 3 is unusable, as today.
- FR4.4 The screen summary of `export` shall follow FR3.

### FR5 Combine
- FR5.1 `combine` shall compute manual hours itself from the rates in effect (including `--rates-file`), using the scope and the complexity level stored in each v3 export.
- FR5.2 A v3 export with an empty level, and every v1 or v2 export, has no complexity: its manual hours are the unscaled medium figures (FR2.4), marked `no complexity`. v1 files keep their blank hours, as today.
- FR5.3 Mixed v1, v2 and v3 files in one run shall work. The newest-export-wins rule per (person, intent) is unchanged.

### FR6 Documentation and version
- FR6.1 `README.md`, `SKILL.md` and `USAGE` shall explain how complexity is measured, the levels, the new rates file fields and what an intent without complexity shows.
- FR6.2 The package version shall be bumped for the new feature and the new export format.

## Non-Functional Requirements

- NFR1 Backward compatibility: an intent with no complexity, every v1 and v2 export, and every invocation that does not touch complexity shall give the credit and hours figures of 1.3.0 for the same input.
- NFR2 Determinism: for the same audit, session, intent, record, rates and export files, the output shall be byte-for-byte identical on every run.
- NFR3 Verifiability: each requirement FR1 to FR6 shall have at least one automated test that fails when the requirement is broken, and the existing 68 tests shall stay green, except where the old behaviour is deliberately replaced (format version limit, table layout, package version).
- NFR4 Zero runtime dependencies and Node 22 or later, as today.
- NFR5 Privacy: nothing leaves the machine; an export holds a level name and no paths, requirement text or names beyond today's fields.

## Constraints

- Plain JSON rates file in the project, no new dependency.
- Complexity is read only from files the tool already reads or sits beside (the audit and the intent's `traceability.json`); it does not run git.
- The figures are estimates by the team, not measured data; the report keeps labelling them as estimates.

## Assumptions

- A1 [Q1] Complexity points are stages with a window plus requirement IDs (FR1.2). This is the analyst's reading of "how many stages ran and how many requirements it has"; the person confirms it at approval.
- A2 [Q1] The limits 20 and 45 are proposals. They put a small express change near the middle (about 40 points) and a full enterprise run in `large`. They can be changed in the rates file.
- A3 [Q3] The built-in `small` and `large` hours are proposed as half and double the `medium` hours of the same scope and stage (Appendix A). The person confirms the rule at approval.
- A4 [Q4, Q5] Q4 B says no complexity is shown unscaled and marked. Q5 A says v1 and v2 files count as the middle size. Both are met by reading "middle size" as the unscaled medium figures with the `no complexity` mark: the figure is the same, and the mark says it is not a measured level.
- A5 [Q1] The IDs counted are the entries of the `ids` list in `traceability.json`, sub-requirements included.

## Out of Scope

- Setting complexity by hand (a flag, a rates file entry per intent, or an `intents.json` field).
- Measuring complexity from the code the intent changed (git files or lines).
- Cost in money, per-person rates, and changing how credits are attributed.
- Pushing or publishing the release.

## Open Questions

- None blocking. A1, A2 and A3 need the person's confirmation at approval.

## Appendix A: Proposed built-in hours by level

For each of the scopes `poc`, `refactor`, `express` and `default`, and for every stage in the stage graph:

| Level | Hours |
|---|---|
| small | half of the scope's medium hours for that stage (0 stays 0) |
| medium | the figures of 1.3.0 (unchanged) |
| large | double the scope's medium hours for that stage (0 stays 0) |

The three bootstrap stages stay at 0 in every level. A stage that is not listed uses the level's `default`, which is half (small) or double (large) of the scope's medium `default`.

## Sources

- [desc] Initial description: add an estimate for work done without AI-DLC based on complexity, not just hours per intent.
- [Q1] Complexity is measured from the intent's own AI-DLC record.
- [Q2] The tool works complexity out itself; nothing sets it.
- [Q3] Each complexity level has its own hours per stage.
- [Q4] An intent with no complexity is marked and shown unscaled.
- [Q5] The export stores complexity (format v3); `combine` computes hours from its own rates; v1 and v2 count as the middle size.
- [assumption] A1 to A5 above.

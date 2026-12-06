# Requirements: COCOMO II manual-hours baseline (`cocomo h`)

## Intent Analysis

The tool shows two manual-hours figures per stage, both the team's own estimates: `manual h` from a hand-picked rate table, and `adj manual h`, that figure times a multiplier judged from the stage's artifacts. This intent adds a third, independently computed figure, `cocomo h`, from the COCOMO II effort model, for stages where a code size exists (the lines written during the stage). The three figures are shown side by side so that two different estimation methods can be compared; none is authoritative and nothing combines them.

Type: enhancement of an existing package (brownfield), in `aidlc-stage-credits/`. New: one pure-logic module, `cocomo.mjs`, an optional `cocomo` block in the rates file, a `cocomo h` column in `report`, a per-stage field in the export (format v5) and its use in `combine`. Complexity: standard.

## Functional Requirements

### FR1 The COCOMO II computation
- FR1.1 A new module `src/cocomo.mjs` shall hold the computation. It reads no file and starts no program; the settings and the size come in as arguments, so the same input always gives the same output.
- FR1.2 For a size in lines of code the effort shall be: `PM = A x KLOC^B x (product of the 17 effort multipliers)`, with `KLOC = lines / 1000`, `B = 0.91 + 0.01 x (sum of the 5 scale factors)`, and `hours = PM x hours per person-month`.
- FR1.3 The defaults are the published COCOMO II.2000 nominal values: `A = 2.94`, every scale factor and every effort multiplier at its nominal rating (scale factors sum to 18.97, so `B = 1.0997`; every multiplier is 1.00), and 152 hours per person-month.
- FR1.4 A size of zero (or none) has no figure; the computation returns no value, never 0 hours.

### FR2 Which stages have a figure
- FR2.1 The size of a stage is the number of lines added in the files written during the stage's audit windows, as `changedFilesInWindows` in `changes.mjs` already counts them (files under `aidlc`, `.kiro` and `.git` are not counted; tests and documentation outside those folders are counted).
- FR2.2 A stage is eligible for a `cocomo h` figure when its size is above zero. Every other stage (no recorded file writes, or none outside the excluded folders) has no figure.
- FR2.3 The COCOMO computation is run once per intent, on the total lines of all the intent's stages that have a size (FR2.2), not once per stage: the scale exponent `B` belongs to a whole project, so applying it to each small slice would punish small stages. The intent figure is `cocomoHours(total lines)`.
- FR2.4 A stage's `cocomo h` is its proportional share of the intent figure: `intent figure x the stage's lines / total lines`. The shares of an intent therefore add up to the intent figure (within floating-point precision), and the intent subtotal is that figure. Intents are never mixed: each intent is computed on its own lines. Because `B` is above 1, the intent figure is larger than the sum of separate per-stage runs would be.

### FR3 The `cocomo` block of the rates file
- FR3.1 The rates file may carry an optional top-level `cocomo` object. It is a reserved key, not a scope. It may hold: `a` (a positive number), `hours_per_person_month` (a positive number), `scale` (an object with any of `PREC`, `FLEX`, `RESL`, `TEAM`, `PMAT`) and `multipliers` (an object with any of `RELY`, `DATA`, `CPLX`, `RUSE`, `DOCU`, `TIME`, `STOR`, `PVOL`, `ACAP`, `PCAP`, `PCON`, `APEX`, `PLEX`, `LTEX`, `TOOL`, `SITE`, `SCED`).
- FR3.2 Each scale factor and multiplier is written as a rating name: `very_low`, `low`, `nominal`, `high`, `very_high` or `extra_high`. The tool carries the published COCOMO II value table for each and looks the rating up. A rating that has no published value for that entry (for example `extra_high` for `RELY`) is refused.
- FR3.3 Every field left out takes its default (FR1.3). A file with no `cocomo` block uses the defaults.
- FR3.4 Layering is the project's existing pattern: `aidlc/stage-credits-rates.json`, when it exists, replaces the built-ins, and `--rates-file <path>` replaces the project file and the built-ins completely, so a `cocomo` block in one file is not merged with one in another. A rates file that holds only a `cocomo` block (no scopes) sets the COCOMO settings and nothing else: the built-in hours rates stay in effect, as for a file that holds only `assistant`.
- FR3.5 A malformed block shall be refused as a malformed rates file is today: an unknown key, an unknown scale factor or multiplier name, an unknown rating name, a rating the entry has no value for, a `scale` or `multipliers` that is not an object, or a non-numeric, zero or negative `a` or `hours_per_person_month`. The message names the file and the field (for example `Rates file r.json: cocomo.multipliers.RELY has no value for rating "extra_high".`), the command exits 1, and the report prints no figures from that file.

### FR4 Report
- FR4.1 `report` shall show a `cocomo h` column beside `manual h` and `adj manual h` for every stage row. A stage with no figure (FR2.2) shows `n/a`, never 0.
- FR4.2 Each intent subtotal shall show the intent figure (the sum of its stages' shares, FR2.4), and the total shall show the sum of the intent figures. A line shall say for how many stages the figure is made (for example `cocomo h: 37.60 over 2 of 8 stages`), so the figure is not read as an estimate of the whole intent's cost.
- FR4.3 The headline (estimated hours saved), `manual h`, `actual h`, `saved h`, `adj manual h` and `adj saved h` are unchanged. `cocomo h` is not used to compute any saved-hours figure.
- FR4.4 When no session record can be found for the project, so that no file writes are known, every stage shows `n/a`; the credit columns behave as today.

### FR5 Export file format v5
- FR5.1 `export` shall write `format_version: 5` files that carry, for each stage, `cocomo_hours` (the stage's share of the intent figure, in hours, or null when the stage has none, FR2.4), in addition to everything v4 carries. Nothing else about the size is stored: no lines, no paths, no file names.
- FR5.2 The CSV form shall carry the same added field, with a header row that names it.
- FR5.3 The tool shall still read v1, v2, v3 and v4 export files unchanged. A file with a version higher than 5 is unusable, as today.
- FR5.4 The screen summary of `export` shall follow FR4.2.

### FR6 Combine
- FR6.1 `combine` shall show `cocomo h` per stage from the `cocomo_hours` stored in each v5 export, with the same `n/a` rule and the same count line as FR4.2. It does not recompute the figure, so `--rates-file` on `combine` does not change it.
- FR6.2 A v1 to v4 export has no `cocomo_hours`: its stages show `n/a`. Mixed v1 to v5 files in one run shall work. The newest-export-wins rule per (person, intent) is unchanged.

### FR7 Documentation and version
- FR7.1 `README.md`, `SKILL.md` and the root `README.md` shall explain `cocomo h`, which stages have one and how the size is counted, the `cocomo` block with its fields and ratings, the layering, the `n/a` and count line, and export v5. The published value tables shall be listed in the package README so a person can check them.
- FR7.2 The package version shall be raised for the new column and the new export format.

## Non-Functional Requirements

- NFR1 Backward compatibility: every existing figure (credits, `manual h`, `actual h`, `saved h`, `adj manual h`, `adj saved h`, the headline) shall be unchanged for the same input; for the same input the output of `report`, `export` and `combine` differs only by the new column, the new count line and the new export field. Tests that match the exact layout or the export version change deliberately.
- NFR2 Determinism: for the same audit, session, rates and export files the output shall be byte-for-byte identical on every run.
- NFR3 Verifiability: each requirement FR1 to FR7 shall have at least one automated test that fails when the requirement is broken, and the existing tests shall stay green except where NFR1 allows.
- NFR4 Zero runtime dependencies and Node 22 or later, as today.
- NFR5 Privacy: an export holds hours only. `cocomo_hours` is a number; no prompt, path, file name, line count or requirement text is added to any export.
- NFR6 Model fidelity: the built-in value tables are pinned by tests against the published COCOMO II.2000 values: the five nominal scale factors sum to 18.97 (`B = 1.0997`), every multiplier is 1.00 at nominal, and a worked example (10 KLOC, all nominal) gives about 37.0 person-months and about 5,620 hours at 152 hours per person-month.

## Constraints

- No calibration data exists yet. The constants and any overrides are the published model's or the person's; nothing here claims they match this team's actual hours.
- The size comes only from Kiro's recorded file writes (the same source `artifacts` uses); the tool does not run git for it.
- `cocomo h` is an estimate, shown beside two other estimates, and the report keeps labelling the figures as estimates.

## Assumptions

- A1 [Q4] The value tables are the published COCOMO II.2000 Post-Architecture values, written by the analyst from the published model; the person checks them against the model manual at approval (NFR6 pins the nominal values and the worked example).
- A2 [desc] 152 hours per person-month is the COCOMO II standard and the default; it is overridable (FR3.1).
- A3 [desc] A stage with no figure shows `n/a` (the request allows blank or `n/a`; `n/a` is clearer in a text table).
- A4 [Q2] The size is physical lines added, as `changes.mjs` counts them (a whole-file write counts all its lines; a `str_replace` counts the lines of its new text). The request's "added plus modified" is met in that a modified line appears as an added line; removed lines do not reduce the size. The tool does not count logical source statements.
- A5 [Q2] Because Q2 keeps tests and documentation in the size, a stage that writes many tests or a long README gets a larger figure; the person chose this and can see it in `artifacts` by file.
- A6 COCOMO II was calibrated on projects of about 2 KLOC and up. Computing once per intent (FR2.3) removes the penalty on small stages, but an intent that wrote only a few hundred lines is still below that range and its figure is a rough reference. The documentation says so.
- A8 [Q5] While an intent is still running, every stage's share changes whenever any stage writes more lines, because the shares are a split of one figure. An export holds the shares at export time.
- A7 [desc] The `cocomo_hours` stored in an export is the figure at export time, computed with the exporting person's rates file. It is "logged" in the same way as the adjustment multiplier, for later comparison with actual hours.

## Out of Scope

- Applying COCOMO to stages with no code size, and the Early Design model, COCOMO 81, function points or logical-statement counting.
- Reconciling `manual h`, `adj manual h` and `cocomo h` into one number, or choosing between them.
- Calibrating the constants or tuning the overrides from historical data (manual override only).
- Any change to how `manual h` or `adj manual h` are computed.
- Reading git diffs for the size.

## Open Questions

- None blocking. A1 (the value tables) and A4 (physical lines added) need the person's confirmation at approval.

## Appendix A: Published COCOMO II.2000 values used

Scale factors (`B = 0.91 + 0.01 x sum`):

| Factor | very_low | low | nominal | high | very_high | extra_high |
|---|---|---|---|---|---|---|
| PREC | 6.20 | 4.96 | 3.72 | 2.48 | 1.24 | 0.00 |
| FLEX | 5.07 | 4.05 | 3.04 | 2.03 | 1.01 | 0.00 |
| RESL | 7.07 | 5.65 | 4.24 | 2.83 | 1.41 | 0.00 |
| TEAM | 5.48 | 4.38 | 3.29 | 2.19 | 1.10 | 0.00 |
| PMAT | 7.80 | 6.24 | 4.68 | 3.12 | 1.56 | 0.00 |

Effort multipliers (a dash means the model gives no value for that rating, so it is refused):

| Multiplier | very_low | low | nominal | high | very_high | extra_high |
|---|---|---|---|---|---|---|
| RELY | 0.82 | 0.92 | 1.00 | 1.10 | 1.26 | - |
| DATA | - | 0.90 | 1.00 | 1.14 | 1.28 | - |
| CPLX | 0.73 | 0.87 | 1.00 | 1.17 | 1.34 | 1.74 |
| RUSE | - | 0.95 | 1.00 | 1.07 | 1.15 | 1.24 |
| DOCU | 0.81 | 0.91 | 1.00 | 1.11 | 1.23 | - |
| TIME | - | - | 1.00 | 1.11 | 1.29 | 1.63 |
| STOR | - | - | 1.00 | 1.05 | 1.17 | 1.46 |
| PVOL | - | 0.87 | 1.00 | 1.15 | 1.30 | - |
| ACAP | 1.42 | 1.19 | 1.00 | 0.85 | 0.71 | - |
| PCAP | 1.34 | 1.15 | 1.00 | 0.88 | 0.76 | - |
| PCON | 1.29 | 1.12 | 1.00 | 0.90 | 0.81 | - |
| APEX | 1.22 | 1.10 | 1.00 | 0.88 | 0.81 | - |
| PLEX | 1.19 | 1.09 | 1.00 | 0.91 | 0.85 | - |
| LTEX | 1.20 | 1.09 | 1.00 | 0.91 | 0.84 | - |
| TOOL | 1.17 | 1.09 | 1.00 | 0.90 | 0.78 | - |
| SITE | 1.22 | 1.09 | 1.00 | 0.93 | 0.86 | 0.80 |
| SCED | 1.43 | 1.14 | 1.00 | 1.00 | 1.00 | - |

## Sources

- [desc] Initial description: add a second, independently-computed manual-hours baseline for size-eligible stages, derived from COCOMO II effort estimation (full text in `project-description.json`).
- [Q1] Any stage with counted lines of code is eligible.
- [Q2] Lines added in every written file except `aidlc`, `.kiro` and `.git` count.
- [Q3] `cocomo h` is shown in `report` and stored per stage in the export (format v5), so `combine` shows it too.
- [Q4] Scale factors and multipliers are written by rating name, with the published tables built in.
- [Q5] Change requested at Deployment Execution: COCOMO is run once on the intent's total lines and the result is split back to the stages in proportion to their lines (FR2.3, FR2.4).
- [assumption] A1 to A7 above.

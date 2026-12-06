# Requirements: remove the `cocomo h` count lines

## Intent Analysis

Since 1.7.0 the report prints, below the table, a line `cocomo h: <figure> over <n> of <m> stages` for the whole run, and with more than one intent an indented line per intent (for example `261206-cocomo-baseline: cocomo h: 584.24 over 2 of 10 stages`). The person asked to remove these lines from the report. The `cocomo h` column and the figures on the subtotal and total rows stay: they are the figure, and only the explanatory count lines go.

The same line is also printed by `export` (its screen summary) and by `combine`, from the same function. The request names only the report; this intent removes the line everywhere it is printed, so the three commands agree (assumption A1).

Type: removal of printed output in an existing package (brownfield), in `aidlc-stage-credits/`. Complexity: simple. No computation changes.

## Functional Requirements

### FR1 No count lines
- FR1.1 `report` shall print no line that starts with `cocomo h:` and no indented per-intent line of the form `<intent>: cocomo h: ...`.
- FR1.2 `export` shall print no `cocomo h:` line in its screen summary.
- FR1.3 `combine` shall print no `cocomo h:` line.
- FR1.4 The helper that builds the line (`cocomoCountLine`) and the counts only it used may be removed with it, as long as nothing else that is printed or exported changes.

### FR2 Everything else stays
- FR2.1 The `cocomo h` column, its `n/a` for a stage with no figure, the intent subtotal, the total, the headline and every other figure and column shall print exactly as before.
- FR2.2 The `cocomo_hours` field of an export (format v5), its CSV column, the computation (once per intent, split by share of lines) and the `cocomo` block of the rates file are unchanged.
- FR2.3 A line count is not printed anywhere in another form (for example in a footnote or on stderr).

### FR3 Tests and documentation
- FR3.1 The tests that match the count line shall be changed to check that the line is absent; every other assertion in them (the figures and shares) stays. No test is removed without a replacement that checks the same figure from the column or the subtotal row.
- FR3.2 `README.md`, `SKILL.md` and the root `README.md` shall no longer describe the count line; where they say how to read the figure they shall say it is on the subtotal and total rows.
- FR3.3 The package version shall be raised for the changed output.

## Non-Functional Requirements

- NFR1 Compatibility: file formats are unchanged. Only printed text changes.
- NFR2 Determinism: the same input gives byte-identical output.
- NFR3 Verifiability: FR1 to FR3 each have a test or a checked file that fails when the requirement is broken; the existing tests stay green except where FR3.1 changes the count-line assertions.
- NFR4 Zero runtime dependencies and Node 22 or later, as today.

## Assumptions

- A1 [desc] The lines are removed from `export` and `combine` as well as from `report`, because they print the same line from the same function. If the person wants them to stay in one of those commands, they say so.
- A2 The version goes to 1.7.2 (a patch: printed text only). The person confirms at approval.
- A3 This supersedes FR4.2 (the count line), FR5.4 and the count line of FR6.1 of the earlier intent `261206-cocomo-baseline`.
- A4 Without the count line, nothing next to a subtotal says how many stages the `cocomo h` figure is made of, so it could be read as an estimate of the whole intent. The README says it covers the stages that wrote lines, and that the other stages show `n/a`.

## Out of Scope

- Changing the `cocomo h` column, the computation, the export format or the rates file.
- Any other line of the report.

## Open Questions

- None blocking. A1 and A2 need the person's confirmation at approval.

## Sources

- [desc] Initial description: can you remove this from the report, with the lines `cocomo h: 4244.11 over 12 of 82 stages` and the nine per-intent lines `<intent>: cocomo h: ... over ... stages` pasted from the person's report.
- [assumption] A1 to A4 above.

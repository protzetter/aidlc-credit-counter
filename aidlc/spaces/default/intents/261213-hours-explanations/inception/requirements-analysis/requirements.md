# Requirements: explain the manual hours and the COCOMO hours in the report

## Intent Analysis

The report shows `manual h`, `adj manual h` and `cocomo h` (with `actual h`, `saved h` and `adj saved h`), but nothing in the output says what they are or how they were worked out. The explanation lives only in `README.md` and `SKILL.md`. The person wants the explanation in the report itself.

From the answers:
- **Where (Q1 D):** everywhere the hours are shown, that is the text report, `combine` (text and page) and the `report --html` page. `export` keeps its one-line summary.
- **When (Q2 A):** always, added at the end of the output.
- **What (Q3 C):** the definitions, plus the settings in effect for the run, plus the inputs per intent.
- **Page layout (Q4 A):** one section at the end of the page, "How the hours are worked out".

Type: change of an output of an existing package (brownfield), in `aidlc-stage-credits/`. Complexity: standard.

## Functional Requirements

### FR1 Where and when the explanation appears
- FR1.1 The text output of `report` shall end with an explanation block whenever it prints the hours figures. The block follows the table and any footnote, after one empty line, and starts with the line `How the hours are worked out:`.
- FR1.2 The text output of `combine` shall end with the same kind of block whenever it prints its hours table, after the table and its notes. When `combine` prints `Estimated hours saved: not available (no export has hours).`, no block is printed.
- FR1.3 The `report --html` and `combine --html` pages shall end with a section headed "How the hours are worked out", after the charts and before the notes. It carries the same content as the text block (FR2 to FR4) as headings, paragraphs and lists, with the per-intent inputs (FR4) as a table.
- FR1.4 `export` is unchanged: its standard output keeps its one-line hours summary, and the export file format (v5) is unchanged.
- FR1.5 Every line printed before the block today stays exactly as it is: the headline, counts line, table, subtotal and TOTAL rows, footnote and notes. The block is only added after them, and the exit codes are unchanged.

### FR2 Definitions (fixed text)
- FR2.1 `manual h`: the hours the stage would take done by hand. It is read per stage from the hours table for the intent's scope and complexity level: the built-in table, the project's rates file, or the file given with `--rates-file`. A stage the table has no figure for counts 0 and is marked `no rate`.
- FR2.2 Complexity level: `small`, `medium` or `large`, from the intent's points (distinct stages with a time window, not counting the three bootstrap stages, plus the requirement IDs in the intent's requirements traceability). `no complexity` means the intent has no requirements traceability, so the unscaled medium hours are used.
- FR2.3 `actual h`: the elapsed time of the stage's windows in the audit log. `saved h` = `manual h` minus `actual h`. It is an estimate and may be negative.
- FR2.4 `adj manual h`: `manual h` times the stage's multiplier from the adjustments file (1 when there is none, or with `--no-llm-adjust`). The multiplier is limited to 0.25 to 4.0, and the `*` marks a limited one. `adj saved h` = `adj manual h` minus `actual h`.
- FR2.5 `cocomo h`: a COCOMO II estimate of the effort from the lines written to the project during the intent. The lines come from the file writes in the Kiro sessions, not counting `aidlc/`, `.kiro/` and `.git/`; tests and docs count. The formula is `PM = A × KLOC^B × EM` and hours = `PM × hours per person-month`. The figure is worked out once per intent from all its lines, then shared out over the stages by their lines, so the subtotal row holds the intent's figure.
- FR2.6 `cocomo h` is a reference only. It is not part of `saved h`, `adj saved h` or the headline. It is a rough reference below about 2,000 lines.
- FR2.7 `n/a` in `cocomo h` means the stage (or intent) has no lines written. For `combine`, it means no figure in the export.
- FR2.8 For `combine`, the block also says: manual hours are recomputed from the hours table in effect for this run, using each export's scope and complexity level. `cocomo h` and the multipliers are taken from the exports as their authors computed them.

### FR3 Settings in effect for the run
- FR3.1 Hours table source, as one of three: "the built-in table", "the project's rates file" or "the file given with `--rates-file`". When a rates file holds only `cocomo`, `assistant` or `complexity`, the built-in hours table applies and the line says so.
- FR3.2 Complexity limits in effect: small up to N points, medium up to M, large above. These come from the defaults or the rates file's `complexity`.
- FR3.3 Built-in level scaling, when the built-in table is used: small is half and large is double the medium hours.
- FR3.4 COCOMO settings in effect, for `report` only: A, the exponent B with its scale-factor sum, the product of the effort multipliers, and hours per person-month. Each scale factor or effort multiplier whose rating is not `nominal` is listed with its rating. When all are nominal, the block says so in one line.
- FR3.5 Adjustments: whether an adjustments file was used, or `--no-llm-adjust` was given, or there is none (multipliers 1).

### FR4 Inputs per intent
- FR4.1 For `report`, one line per intent shown (text) or one table row (page) with:
  - the intent name;
  - its complexity points, split into stages and requirement IDs, and its level, or `no complexity`;
  - the lines counted for COCOMO, or `none`;
  - the intent's COCOMO figure in hours (`n/a` without lines);
  - the number of stages without a rate, when there is any.
- FR4.2 For `combine`, one line or row per intent and person with: the scope, the complexity level from the export (`no complexity` for v1 and v2), and the `cocomo h` total from the export (`n/a` when none). Points and lines are not in an export, so they are not shown.
- FR4.3 The figures in the block agree with the table: the COCOMO figure of an intent equals its `cocomo h` subtotal, and the scope and level are those the table used.

### FR5 Output rules
- FR5.1 The same input gives byte-identical text and HTML. The block holds nothing taken from the clock.
- FR5.2 The block names no file path, prompt or file content. It names a source only as one of the three words of FR3.1. Intent and person names are escaped on the page.
- FR5.3 The page section uses real structure: headings, lists, and a table with a caption and header cells with `scope`. It needs no script.
- FR5.4 Numbers use the same formatting as the table: two decimals for hours, whole numbers for points and lines.

### FR6 Documentation and version
- FR6.1 `README.md`, `SKILL.md` and the root `README.md` shall say that the report, `combine` and the pages end with an explanation of the hours, and what it holds.
- FR6.2 `SKILL.md` shall tell Kiro that the block is part of the output, so it is shown, not summarised away.
- FR6.3 The package version shall be raised for the changed output.

## Non-Functional Requirements

- NFR1 Compatibility: every figure, every option, the export format and every line printed today are unchanged (FR1.5). The only change is the added block and the added page section.
- NFR2 Determinism: the same input gives byte-identical output (FR5.1).
- NFR3 Verifiability: each requirement FR1 to FR6 has at least one automated test that fails when it is broken. The existing tests stay green. A test that checks the whole output, or that the output ends at the table, may be updated for the added block, while the lines it checks keep their content.
- NFR4 Zero runtime dependencies, Node 22 or later.
- NFR5 Readability: the text block is at most about 25 lines plus one line per intent (or per intent and person), with lines that fit in 100 characters except a long intent name.

## Constraints

- The explanation must not change any figure or any existing line (Q2 A adds, it does not edit).
- The definitions must match what the code does. Their values (limits, COCOMO settings) are read from the settings in effect, not written as fixed numbers, except the fixed rules of FR2.

## Assumptions

- A1 [Q2] "Always" makes the text output longer for everyone. Anyone who reads the output with a script still finds every earlier line in its place, because the block comes after everything printed today.
- A2 [Q3] For `combine`, the COCOMO settings are not shown. Each export's figures were computed with its author's settings, which the export does not carry. The block says so (FR2.8).
- A3 [Q3] The rates source is named by kind, not by path, so a shared page carries no path (as the HTML page rules of 1.8.0 and 1.9.0).
- A4 [Q1] `export` keeps its summary unchanged. The person can run `report` for the explanation.
- A5 The version goes to 1.10.0. The person confirms at approval.
- A6 The explanation is in English, like the rest of the output.

## Out of Scope

- Changing how any hours figure is computed.
- A `--no-explain` option, an explanation in `export` or in `artifacts`, notes on each chart.
- Explaining credits (the report already labels them).

## Open Questions

- None blocking. A2, A3 and A5 need the person's confirmation at approval.

## Sources

- [desc] Initial description: I want to prpvide explanation on the manual hours and cocomo hours in the report.
- [Q1] D: everywhere the hours are shown (text report, combine text and page, report page); export keeps its summary.
- [Q2] A: always, at the end of the output.
- [Q3] C: definitions, settings in effect and per-intent inputs.
- [Q4] A: one section at the end of the page, "How the hours are worked out".
- Code scan: `inception/reverse-engineering/developer-scan.md` (where the hours are computed and printed, the current wording) and the code knowledge base `aidlc/spaces/default/codekb/aidlc-credit-counter/`.
- [assumption] A1 to A6 above.

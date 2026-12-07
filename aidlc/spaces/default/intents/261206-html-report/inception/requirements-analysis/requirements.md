# Requirements: HTML form of `report` and `combine`

## Intent Analysis

The tool prints its reports as plain text tables. The person asked to "publish an html report as well". From the answers: a self-contained HTML file is written to disk, from `report` and from `combine`, with the same content as the text and no script, and the person opens or shares the file themselves. Nothing is uploaded and no site is built.

Type: new output option on two existing commands (brownfield), in `aidlc-stage-credits/`. Complexity: standard.

## Functional Requirements

### FR1 The `--html` option
- FR1.1 `report` shall accept `--html <file>` (also `--html=<file>`). It still prints the text report on screen as before and, in addition, writes the HTML file.
- FR1.2 `combine` shall accept `--html <file>` (also `--html=<file>`). It still prints its text output as before and, in addition, writes the HTML file.
- FR1.3 `--html` without a file name is a usage error, as for the other options that need a value (exit code 1, the usage text).
- FR1.4 The command line text (`USAGE`) shall list `--html <file>` and `--force` for `report` and `combine`.

### FR2 What the report page holds
- FR2.1 The `report` page shall hold the same information as the text report: the headline line (estimated hours saved, with its notes), the line with the numbers of intents, sessions and credit records, and the table with the columns credits, `manual h`, `actual h`, `saved h`, `adj manual h`, `cocomo h` and `adj saved h`; each intent's name (with its complexity level) with its stages and a subtotal row; the `outside any stage` row; the TOTAL row; and the footnote about limited multipliers when the text prints it.
- FR2.2 A stage with no `cocomo h` figure shows `n/a` in the page, as in the text.
- FR2.3 Warnings that the text puts on standard error stay on standard error and are not written into the page.

### FR3 What the combine page holds
- FR3.1 The `combine` page shall hold the same information as the text output: one table per intent (stage, person, credits, with its team total), the overall team total, and the hours block (the headline with its notes, then the table of intent, person, scope, complexity, `manual h`, `actual h`, `saved h`, `adj manual h`, `cocomo h`, `adj saved h` and the `TEAM TOTAL` row), and any note the text prints about files left out or skipped.
- FR3.2 A combine run that stops with an error, or has no usable export file, writes no page.

### FR4 The page itself
- FR4.1 The page is one self-contained HTML5 file with its own CSS in the file. It has no JavaScript, no external stylesheet, font, image or script, and makes no network request, so it opens offline in any browser.
- FR4.2 Text from the data (intent, stage and person names, notes) is escaped, so a name holding `<`, `>`, `&` or a quote cannot change the page.
- FR4.3 The page uses real tables (a caption, header cells with `scope`), a `lang` attribute, a title naming the report, and a viewport tag, so it reads well on a narrow screen and with a screen reader. Numbers are right-aligned.
- FR4.4 The page holds no date or time and nothing taken from the clock, so the same input always gives the same file.

### FR5 Writing the file
- FR5.1 `--html <file>` writes the file only after the figures are computed; a command that stops with an error writes nothing.
- FR5.2 An existing file is not replaced unless `--force` is given (as for `export`); without it the command prints a message naming the file, writes nothing, and exits 1. The text report is still printed on screen first only when the command can go on; a refused write does not hide the figures (the figures are printed, the message goes to standard error, exit code 1).
- FR5.3 The file is written in one step (a temporary file beside it, then a rename), so a failure leaves an existing file whole. A folder that does not exist, or a path that cannot be written, gives a message and exit code 1.

### FR6 Documentation and version
- FR6.1 `README.md`, `SKILL.md` and the root `README.md` shall explain `--html` and `--force` for `report` and `combine`, what the page holds, that it is a plain file the person opens or shares, and (as a short note) how to publish it themselves, for example by attaching it to a release or putting it on a web page; nothing is uploaded by the tool.
- FR6.2 The package version shall be raised for the new option.

## Non-Functional Requirements

- NFR1 Compatibility: without `--html` every command prints exactly what it printed before, and file formats are unchanged.
- NFR2 Determinism: the same input gives byte-identical text and HTML.
- NFR3 Privacy: the page holds only what the text output holds (names of intents, stages and persons, hours, credits). No file path, prompt or requirement text, and no data from outside the run.
- NFR4 Verifiability: each requirement FR1 to FR6 has at least one automated test that fails when it is broken; the existing tests stay green.
- NFR5 Zero runtime dependencies and Node 22 or later, as today; the HTML is built with plain string code.
- NFR6 Accessibility: the page meets the structure in FR4.3 and has sufficient colour contrast (dark text on a light background, no meaning carried by colour alone).

## Constraints

- No JavaScript and no outside resource in the page (answer Q3 A).
- The tool does not upload or serve the page (answer Q1 A).

## Assumptions

- A1 [Q1] "Publish" means writing the file; the README says how to put it somewhere (a release asset, a web page) as a note only.
- A2 [Q2] `export` gets no HTML form; its output is a data file.
- A3 [Q4] `--force` is added to `report` and `combine` with the same meaning as for `export`.
- A4 [Q3] The static page has no charts and no sorting; a dashboard or sortable columns would be a later change.
- A5 The version goes to 1.8.0 (a new option). The person confirms at approval.
- A6 The page shows the figures exactly as the text shows them (two decimals for hours, three for credits); no rounding differs.

## Out of Scope

- Uploading, serving or scheduling the page, GitHub Pages and release-asset automation.
- An HTML form of `export`, `artifacts` or `adjust`.
- JavaScript, charts, sorting, dark mode toggles and theming options.
- Any change to the figures or to the text output.

## Open Questions

- None blocking. A5 needs the person's confirmation at approval.

## Sources

- [desc] Initial description: can you publish an html report as well.
- [Q1] Write a self-contained HTML file on disk; the person shares it.
- [Q2] `report` and `combine` get the HTML form.
- [Q3] A static page with the same content as the text, no JavaScript.
- [Q4] `--html <file>` beside the text output; an existing file is replaced only with `--force`.
- [assumption] A1 to A6 above.

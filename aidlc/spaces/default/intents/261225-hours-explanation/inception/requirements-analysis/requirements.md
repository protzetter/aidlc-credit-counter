# Requirements: a clearer "How the hours are worked out" block

## Intent analysis

The person wants the block "How the hours are worked out" reviewed and rebuilt so that a reader who did not run the tool can see exactly how each hour figure is made, which hours table was used and how to change it. Source: initial description `[desc]` "review the "How the hours are worked out" block: use the word "hours" instead of "h" everywhere, display the current rate table and how to change it, and make it clearer and more explicit".

Goal: one block, identical in meaning on every surface (text report, `--html` pages, `combine` output and the dashboard), that (1) says "hours" in words, (2) explains each figure with a definition, a formula and a worked example with the reader's own numbers, (3) prints the hours table in effect for the scopes in the run, and (4) tells step by step how to change that table.

## Functional requirements

- **FR1 Say "hours".** Every text a reader sees that uses the abbreviation `h` as a unit or in a column label shall use the word "hours", and the abbreviation `adj` shall be spelled "adjusted". `[desc]` `[Q4: A]`
  - **FR1.1** The text report and `combine` table headings read `manual hours`, `actual hours`, `saved hours`, `adjusted manual hours`, `COCOMO hours` and `adjusted saved hours`; the `calibrate` table reads `manual hours`, `COCOMO hours` and `lines per hour`.
  - **FR1.2** Figures carry the unit in words: `1,613.6 hours`, `manual 1,896.00 hours minus actual 282.39 hours` (headline, notes, chart values, hover texts, tiles).
  - **FR1.3** The `--html` pages (report and combine), their chart series labels and their summary table use the same words.
  - **FR1.4** The dashboard (tiles, card figures, detail table headings, definition line, explanation block) uses the same words, and its committed bundle is rebuilt.
  - **FR1.5** `README.md`, `aidlc-stage-credits/README.md`, `aidlc-stage-credits/SKILL.md` and `docs/estimation_user_manual.md` use the same words.
  - **FR1.6** Names that other programs read stay unchanged: the export fields `elapsed_hours` and `cocomo_hours` and the CSV columns (export format 5), the JSON keys of the rates and adjustments files, and the command-line options. `[Q4: A]` `[Q5: A]`
- **FR2 Block structure.** The block shall have these parts, in this order, each with a plain heading: what the figures mean (FR3), the settings in effect (FR4), the hours table in effect (FR5), how to change the hours table (FR6), and the inputs per intent (FR7). The block keeps the title "How the hours are worked out". `[desc]`
- **FR3 Each figure explained.** For each of `manual hours`, `actual hours`, `saved hours`, `adjusted manual hours`, `adjusted saved hours`, `COCOMO hours` and the complexity level the block shall give a definition in one plain sentence, the formula in words, and a worked example with the numbers of the first intent in the report (the first stage of that intent that has hours in the table), for example "code-generation, scope express, level medium: manual hours 89.60 (from the hours table), actual hours 2.74 (the time the stage ran in the audit log), saved hours = 89.60 minus 2.74 = 86.86". `[Q3: A]`
  - **FR3.1** The example is computed from the data of the run, never typed in; the same input gives the same example.
  - **FR3.2** When the report has no stage with hours (or `combine` has no exported hours), the worked example is left out and the block says so in one line.
  - **FR3.3** The block says in words what `no rate`, `no complexity`, the `*` mark (multiplier limited to 0.25 to 4.0) and `n/a` mean.
- **FR4 Settings in effect, with where each comes from.** Each setting line (hours table source, complexity limits, COCOMO settings and calibration factors, adjustments) shall also say how to change it in one clause (for example "change it with the `complexity` entry of the rates file"). The hours table source names the project file `aidlc/stage-credits-rates.json` when that file is used, says "the built-in table" otherwise, and says "the file given with --rates-file" without printing its path. `[desc]`
- **FR5 The hours table in effect.** The block shall print the hours table in effect. `[Q1: A]`
  - **FR5.1** For each scope used by at least one intent in the run it prints a table with one row per stage and three columns, small, medium and large hours, resolved with the same fallback rules as the calculation (level value, level default, scope value, scope default, `default` scope value, `default` scope default, else 0 with `no rate`).
  - **FR5.2** Each intent's own scope and complexity level is named, and the column of its level is marked, so the reader sees which numbers the intent used (`no complexity` marks the medium column).
  - **FR5.3** Stages with 0 hours in every level are not rows; they are named in one line under the table. A stage whose hours come from a fallback (not listed for the scope) is marked.
  - **FR5.4** The table follows the stage order of the tool (`STAGES`), shows the source of the table (built-in, project file or `--rates-file`) in its caption, and shows hours with 2 decimals.
  - **FR5.5** In `combine`, the table is computed from the rates in effect on the machine running `combine` and for the scopes and levels stored in the exports; the block says that exports do not hold manual hours and that the table may differ from the author's.
- **FR6 How to change the hours table.** The block shall explain in plain steps: `[Q2: A]`
  - **FR6.1** where the file goes (`aidlc/stage-credits-rates.json` in the project root) and the option `--rates-file <path>` (accepted by report, export, combine, dashboard, adjust and calibrate), and that `--rates-file` replaces the project file;
  - **FR6.2** the three rules: the file replaces the built-in table completely (nothing is merged), a stage that is not listed falls back to the scope's `default` hours and then to the `default` scope, and numbers must be zero or more; a bad file is refused with a message naming the file, scope and stage;
  - **FR6.3** a short JSON example with a scope, `default`, `stages` and a `levels` entry for `large`, and the optional `complexity` entry for the small and medium limits;
  - **FR6.4** how to start: copy the rows of the table shown in the block (the built-in table has 33 stages in 4 scopes) and how to see the effect: run the same command again and read the `manual hours` column and the table in the block;
  - **FR6.5** that `calibrate --yes` changes only the COCOMO factors, never the hours table.
- **FR7 Inputs per intent.** The per-intent inputs (points as stages plus requirement IDs, level, lines counted, COCOMO figure, stages without a rate) shall also name the intent's scope, and shall use "hours" and "lines per hour" in words.
- **FR8 All surfaces.** The same block (FR2 to FR7) appears at the end of the text of `report` and `combine`, in the `report --html` and `combine --html` pages, and in the dashboard's explanation. `export` still prints no block. When `combine` has no exported hours it still prints no block. `[desc]`
  - **FR8.1** In the HTML pages and the dashboard the table has a caption, header cells with `scope`, right-aligned tabular numbers, and scrolls sideways inside its own frame instead of widening the page.
- **FR9 Documentation.** The four documents of FR1.5 describe the new block, the hours table display and how to change it with the same words, and the user manual states the version in which this arrives.

## Non-functional requirements

- **NFR1 Safe text.** Scope names and stage names come from files the person edits; every name placed in HTML shall be escaped, as the block does today.
- **NFR2 Deterministic.** The same input gives the same text and the same HTML bytes.
- **NFR3 Readable width.** In the text output, every line of the block is at most 100 characters; table rows of the hours table are at most 100 characters.
- **NFR4 Accessible.** The block's HTML keeps one heading level order (the block's `h2` then `h3`), tables have captions and scoped headers, and nothing in the block depends on colour. The dashboard's text keeps WCAG 2.1 AA contrast (unchanged tokens).
- **NFR5 Offline and dependency-free.** No new dependency and no network use in the command-line tool; the dashboard bundle stays one offline file. The dashboard bundle (`dist/app.js`, `dist/app.css`) is rebuilt and committed.
- **NFR6 Compatible.** Calculations, rate values, export format 5, the rates and adjustments file formats, the command-line options and the exit codes do not change. Files exported by earlier versions are still read.
- **NFR7 Tests.** The existing suite stays green after its pinned strings are updated to the new words (every changed pin is listed in `code-summary.md`), the guards that assert a removed line stays removed (`cocomo h:` as a line start) are rewritten to guard the new label, and a targeted regression test covers each of FR1, FR3, FR5, FR6 and FR8 (the bugfix floor).

## Constraints

- Plain Node ESM, Node 22 or newer, no dependencies in `aidlc-stage-credits/package.json`; React only in `aidlc-stage-credits/dashboard/`.
- Text table column widths follow the heading text, so longer headings change the layout of the text report; whole-output tests are updated for it.
- The tool is not an official Kiro or AI-DLC product; the disclaimer stays visible.

## Assumptions

- `[assumption]` The abbreviation `adj` is also written out ("adjusted"), because the request asks for more explicit wording.
- `[assumption]` The worked example uses the first intent of the report and its first stage with hours above 0, so the example is stable and from the reader's own data.
- `[assumption]` The change ships as a new minor version (1.14.0), because every printed label changes; the person can ask for another number at the release step.

## Out of scope

- A new `rates` command or any command that writes the hours table (`[Q2: A]`).
- Any change to the export format, the rates and adjustments file formats, or the command-line options (`[Q4: A]`, `[Q5: A]`).
- Changing the rate values, the complexity limits, the COCOMO formula or any calculation.
- The full table of every scope (`[Q1: A]` shows only the scopes in use).
- Visual redesign of the dashboard beyond the new words and the table.

## Open questions

None.

## Sources

- `[desc]` Initial description (project-description).
- `[Q1]` to `[Q5]`: `requirements-analysis-questions.md`.
- Code knowledge base: `aidlc/spaces/default/codekb/aidlc-credit-counter/business-overview.md` (what the tool reports and who reads it), `aidlc/spaces/default/codekb/aidlc-credit-counter/architecture.md` (how the block is built from `explainModel`, the report and combine callers, the dashboard data), `aidlc/spaces/default/codekb/aidlc-credit-counter/code-structure.md` (module layout), and the scan inventory in `aidlc/spaces/default/intents/261225-hours-explanation/inception/reverse-engineering/developer-scan.md` (every place that prints `h`, the tests that pin them, the docs).

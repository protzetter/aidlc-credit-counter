# Requirements Analysis Questions

Intent: add a second, independently computed manual-hours baseline from COCOMO II (`cocomo h`) for stages that have a code size, beside `manual h` and `adj manual h`, with an optional `cocomo` block in the rates file.

Context from the code scan: `changedFilesInWindows` gives added and removed lines per file for each stage window, from Kiro's recorded file writes (`fs_write`, `str_replace`, `fs_append`); a `str_replace` counts its new text as added and its old text as removed, and a whole-file write counts all its lines as added. It does not tell source from tests or docs; it leaves out only paths under `aidlc`, `.kiro` and `.git`. Only `artifacts` and `adjust` read these writes today. `report` and `export` do not read session file writes, and `combine` reads only export files (format v4 stores `elapsed_hours` and a `multiplier` per stage, not manual hours). `parseRates` treats any unknown top-level key as a scope, so a `cocomo` block needs a reserved key like `complexity` and `assistant` have.

Already settled by your request, so not asked again: the formula (A, B from five scale factors, 17 effort multipliers, person-months to hours), neutral defaults, the optional `cocomo` block with overrides, a new module `cocomo.mjs` with no file access, zero new dependencies, blank (not 0) for ineligible stages, a malformed block refused with a named file and field and exit 1, no new prompts or paths in an export, and no combining of the three figures into one.

## Q1. Which stages are eligible for a `cocomo h` figure?

A. Any stage whose window has counted lines of code (so `code-generation`, and also `build-and-test` or any other stage in which source files were written); a stage with none shows blank
B. Only `code-generation` and `build-and-test`, always, and only when they have counted lines; every other stage shows blank
C. Only `code-generation`
X. Other (please specify)

[Answer]: A

## Q2. Which written lines count as the size?

A. Lines added in source files only: test files (under a `test` or `tests` folder, or named `*.test.*`) and documentation (`*.md`) are left out, as are paths under `aidlc`, `.kiro` and `.git`
B. Lines added in every written file except paths under `aidlc`, `.kiro` and `.git` (what the tool counts today), tests and documentation included
C. Lines added in source files and tests, documentation (`*.md`) left out
X. Other (please specify)

[Answer]: B

## Q3. Where is `cocomo h` shown?

A. In `report` only, as a new column and a subtotal; `report` starts reading the session file writes for it, and the figure is blank when no sessions are found
B. In `report`, and stored per stage in the export (a new format version, v5, that older versions of the tool refuse with their usual message) so that `export` shows it and `combine` can show it from the export files
C. In `report` and `export`'s screen summary, but not stored in the file, so `combine` does not show it
X. Other (please specify)

[Answer]: B

## Q4. How are the scale factors and effort multipliers written in the `cocomo` block?

A. By rating name (`very_low`, `low`, `nominal`, `high`, `very_high`, `extra_high`), with the published COCOMO II value tables built in; an unknown name, or a rating the factor has no value for, is refused
B. By the number itself (for example `"PREC": 3.72`), as published; a value that is not a positive number is refused
C. Both: a rating name or a number for each entry
X. Other (please specify)

[Answer]: A

## Change requested at Deployment Execution (after Q1 to Q4)

You asked to compute COCOMO once on the lines of the whole intent instead of once per stage (the scale exponent B is meant for whole projects, so per-stage runs punish small slices), and to allocate the result back to the stages in proportion to their lines if a per-stage breakdown is still wanted. This replaces FR2.3 (each stage computed from its own size alone) and changes the figures FR4, FR5 and FR6 show. Q1 to Q4 stand: any stage with counted lines contributes, every written file outside `aidlc`, `.kiro` and `.git` counts, the figure is stored in export v5, and ratings are written by name.

What follows from it: the intent figure is `cocomo(total lines of all stages that have lines)`; with B above 1 it is larger than the sum of separate per-stage runs. A stage's share is `intent figure x its lines / total lines`, so the shares always add up to the intent figure. While an intent is still running, every stage's share changes whenever any stage writes more lines. Intents are never mixed: each intent is computed on its own.

## Q5. Keep a per-stage breakdown?

A. Yes: each eligible stage shows its proportional share of the intent figure, `n/a` for the others, and the subtotal is the intent figure; the export stores each stage's share as `cocomo_hours` (so `combine` still shows the same breakdown)
B. No: only the intent figure is shown, on the intent's subtotal row and in the count line; stage rows show `n/a` for `cocomo h`; the export stores one `cocomo_hours` per intent instead of per stage
X. Other (please specify)

[Answer]: A

# Test Results

## Build

`npm pack ./aidlc-stage-credits --dry-run`: success. `aidlc-stage-credits@1.8.0`, 17 files, package size 49.1 kB. No tarball was left behind.

## Tests

Command (project root, the stage-level command from `unit-test-instructions.md`): `node --test "aidlc-stage-credits/test/*.test.mjs"`

| Total | Passed | Failed | Skipped |
|---|---|---|---|
| 176 | 176 | 0 | 0 |

170 existing tests and 6 new ones: 4 in `html.test.mjs` (the page shell and escaping, the report model and page, the write rules for `report`, the `combine` page), 1 in `cli.test.mjs` (option parsing) and 1 in `actions.test.mjs` (the text output of one report and one combine pinned to fixed strings). The only existing assertion changed is the package version in `cli.test.mjs` (1.8.0). Exit code 0. Node v22.22.3.

## Coverage

No coverage tool is configured and the Testing Contract sets no line-coverage floor for the express scope. No figure is reported.

## Live check on this project

Run on the real audit trail and sessions; the scratch files were removed afterwards.

- `report --html <file>`: exit 0; a 30 KB page with one table of 115 rows (all intents), and no `<script`, `<link`, `<img` or `http` reference.
- `export` then `combine <export> --html <file>`: exit 0; a 3.4 KB page with 2 tables (the credits table and the hours table), and no script, link, image or `http` reference.
- A second `report --html` onto the existing file, without `--force`: refused with `<file> exists; use --force to replace it.`, exit code 1.

Not done: the pages were not opened in a browser, and no accessibility checker or screen reader was run.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1 | Testing Contract (express, minimal) | existing suite stays green | all 170 earlier tests pass (version assertion updated) | the run above | build-and-test | Met |
| T2 | Testing Contract (express, minimal) | one test per requirement | FR1 to FR6 and NFR1 to NFR6 each have a test or a file that meets them | `cross-unit-traceability.md`, `aidlc engine sensor-traceability` pass | build-and-test | Met |
| T3 | NFR1, NFR2 | text unchanged without `--html`; byte-identical output | the developer's six before-and-after captures matched; a test pins fixed strings | `test/actions.test.mjs`, code summary | build-and-test | Met |
| T4 | FR4.1, FR4.4 | one file, no script, no outside resource, no date | live pages have none; the shell test checks it | live check, `test/html.test.mjs` | build-and-test | Met |
| T5 | FR5.2, FR5.3 | an existing file is refused without `--force` | refused, exit 1, message names the file | live check, `test/html.test.mjs` | build-and-test | Met |
| T6 | NFR5 | no dependencies, Node 22+ | none | `npm pack --dry-run` | build-and-test | Met |
| T7 | Testing Contract CI obligation | n/a | the plan runs no CI Pipeline | `aidlc-state.md` | n/a | N/A |
| T8 | NFR6 | accessible structure and contrast | the structure (caption, `scope`, `lang`, viewport) is tested; no contrast or screen-reader check was run | `test/html.test.mjs` | build-and-test | Met for the structure; contrast and screen reader not verified |

## Findings to review at the gate (not failures of a defined target)

1. **The pages were not opened in a browser.** Their content and structure were read and tested as text, so how they look in a real browser, on a narrow screen, or with a screen reader is not verified. The colours were chosen for contrast (dark text on a light background) but no checker was run.
2. **The report page is large for all intents** (30 KB, 115 table rows on this project), as it holds every intent and stage; use `--intent` to narrow it.
3. **No charts, no sorting** (the person chose the static page).
4. **The working tree holds other uncommitted work** (`patrick.json`, your root README edits). The 176 tests ran on the tree as it is.

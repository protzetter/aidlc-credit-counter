# Test Results: hours explanation (1.10.0)

## Build

| Command | Exit | Result |
|---|---|---|
| `npm pack ./aidlc-stage-credits --dry-run` | 0 | `aidlc-stage-credits@1.10.0`, 19 files, includes `src/explain.mjs` (10.2 kB) |

## Unit tests

| Command | Exit | Total | Passed | Failed |
|---|---|---|---|---|
| Scoped command from `unit-test-instructions.md` (8 test files) | 0 | 138 | 138 | 0 |
| Full suite `node --test "aidlc-stage-credits/test/*.test.mjs"` | 0 | 204 | 204 | 0 |

No coverage floor applies (express, Minimal). The suite was run without coverage.

## Live checks (on this project, scratch folder removed afterwards)

Each new output was compared with the released 1.9.0 code, taken from `git archive HEAD`, on the same data.

| Check | Result |
|---|---|
| `report`: old output is an exact prefix of the new, followed by the block | yes |
| `report` block size | 39 lines for 13 intents (26 fixed lines plus one per intent) |
| Lines over 100 characters in the block | 2 (101 and 103), both input rows with long intent names; NFR5 allows that |
| `report --html` time | 172 ms |
| Two runs | identical text and page |
| `export`: standard output against 1.9.0 | identical apart from the file name; no block |
| `combine` (two exports): old output is an exact prefix of the new, followed by the block | yes; block 29 lines; exit 0 for both |
| `report --html` page | 132,903 bytes; one explanation section, after the last chart; 21 `scope` cells in and after it; 1 script; no `http` |
| `combine --html` page | 21,818 bytes; one section, after the last chart; 9 `scope` cells; 1 script; no `http` |
| Paths | none of the project path, `stage-credits-rates.json` or `stage-credits-adjustments.json` appears in either block or either page |

## Finding (minor)

The `combine` block repeats the sentence "so the subtotal holds the intent figure" from the `cocomo h` definition. The `combine` table has no subtotal row, only one row per intent and person and `TEAM TOTAL`. Each person's `cocomo h` is that person's intent figure, so the sentence fits less well there. It is not wrong about how the figure is made, and no requirement is broken.

## Browser

No real browser engine opened the pages. The section is plain HTML with no script.

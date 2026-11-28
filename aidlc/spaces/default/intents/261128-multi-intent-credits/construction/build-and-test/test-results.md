# Test Results

Second run of this stage, after the person's request to fix the table format and add subtotals (FR2.4) was built.

## Build

- Not applicable: nothing to build (plain JavaScript, no dependencies).
- `npm pack ./aidlc-stage-credits --dry-run`: exit 0, `aidlc-stage-credits@1.1.0`, 10 files, 13.2 kB, no tests or fixtures.

## Unit Tests

- `node --test "aidlc-stage-credits/test/*.test.mjs"` from the project root: exit 0, 56 tests, 56 passed, 0 failed, 0 skipped.
- `npm test --prefix aidlc-stage-credits` (as CI runs it): the same 56 pass.
- Before the table change there were 53; 3 were added for the grouped layout (exact text on a small fixture; subtotal equals the group's sum and subtotals plus "outside any stage" equal the total; a group summing to zero shows `subtotal 0.000`), and the report assertions in `intents.test.mjs` and `actions.test.mjs` were updated to the new layout.
- Covered: FR1.1 (intent list), FR1.2 (`--intent`), FR1.3 (unknown intent), FR2 to FR2.4 (combined table, single "outside any stage" line, overlap rule, grouped layout with subtotals), FR3 (header), FR4 (export unchanged), NFR1 (the total equals the sum), NFR2 (read-only).

## Real-Data Runs (this project)

| Command | Result |
|---|---|
| `aidlc-stage-credits` (all intents) | exit 0; 3 intents, 66 records; subtotals 61.438 + 204.531 + 103.002 plus outside 23.134 = TOTAL 392.105 (run during Code Generation) |
| `aidlc-stage-credits --intent 261128-multi-intent-credits` | exit 0; 1 intent, 67 records; stage rows, `subtotal` 124.046, "outside any stage" 289.103, TOTAL 413.149 |
| `aidlc-stage-credits --intent nope` | exit 1; "Unknown intent: nope. Intents that exist: ..." lists the three |

- A group's printed stage rows can add up to a thousandth more or less than its printed subtotal (first intent: rows add to 61.439, subtotal prints 61.438), because each figure is rounded to 3 decimals separately from the unrounded sums.
- With `--intent`, credits outside the named intent's stages (including the other intents' credits) show on "outside any stage" (289.103), as the requirements say.
- A stage still open at the end of its audit shows 0.000 until it completes (its credits sit on "outside any stage" meanwhile), as the requirements assume.

## Coverage

- No coverage tool was run. The express plan's Testing Contract sets no coverage floor.

## Loop-Back Log

- No loop-back has been used.

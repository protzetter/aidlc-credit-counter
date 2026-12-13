# Unit Test Instructions

## Framework and setup

Node's built-in test runner (`node:test`), Node 22 or later, no dependencies and no configuration file. Nothing to install.

## Runnable before the first test

The existing suite runs with this command, from the project root; run it first to confirm it is green before any change:

```
node --test "aidlc-stage-credits/test/*.test.mjs"
```

## Commands scoped to this work

New and changed test files (run each after its layer is implemented):

```
node --test aidlc-stage-credits/test/charts.test.mjs
node --test aidlc-stage-credits/test/html.test.mjs
node --test aidlc-stage-credits/test/actions.test.mjs
node --test aidlc-stage-credits/test/cli.test.mjs
```

The full suite command above is the final check and also confirms the unchanged files stay green.

## Test scope (Minimal strategy)

At least one test per requirement group and a happy-path test per component, about 16 new tests: the bar chart (values and widths on a shared scale, missing value, negative value, round ticks, titles and hover text, escaping), the timeline (placement, 2 px minimum, open windows), the legend and the script (buttons with `aria-pressed`, the pure rescale function, no `eval`, no network, no storage, no inline event handler), the report page (summary table, each chart and its values, `n/a` not drawn as zero, no stage table, footnote), the combine page (summary table, credits and hours per person, elapsed hours per stage, no timeline, notes, escaping), the unchanged text output, determinism (two runs give the same bytes, no clock), the 1.8.0 `--html` file rules still holding, and the version bump.

Tests deliberately replaced by this work: the 1.8.0 page tests that expect the stage-by-stage table or "no script" on the page (`html.test.mjs`, the page checks in `actions.test.mjs`), and the package version asserted in `cli.test.mjs` (1.9.0).

## Coverage target

The Testing Contract sets no line-coverage floor for the express scope. Every requirement FR1 to FR7 has at least one test that fails when it is broken. Tests read the SVG and the page as text (counts, values, attributes), not as a picture.

## Mocking and test data

No mocks. Audit text, session records, rates files and export files are small inline fixtures written to a temporary folder inside the test run (removed after), as the existing tests do. The pure chart functions are tested with plain numbers and labels. The text-output checks compare with the output captured before the change or with fixed strings.

# Test Results: graphs on the HTML pages (1.9.0)

## Build

| Command | Exit | Result |
|---|---|---|
| `npm pack ./aidlc-stage-credits --dry-run` | 0 | `aidlc-stage-credits@1.9.0`, 18 files, 57.1 kB packed, 194.5 kB unpacked |

## Unit tests

The command from `unit-test-instructions.md` was run once:

| Command | Exit | Total | Passed | Failed | Skipped |
|---|---|---|---|---|---|
| `node --test "aidlc-stage-credits/test/*.test.mjs"` | 0 | 185 | 185 | 0 | 0 |

- At the end of Code Generation the suite had 184 tests. This stage added one: `FR7.1` in `test/html.test.mjs`, which checks that both READMEs and `SKILL.md` describe the graphs, the summary table, the legend buttons, the UTC timeline and that the page loads no outside resource. Without it, FR7.1 had no automated test, against NFR4.
- The new test's first version failed on its own wording: it wanted "no outside resource" literally, while the package README says "no link, image or other outside resource". The check was changed to match "outside resource". This was a fix to the test, not to the docs, and it kept the target.
- No coverage floor applies: the express scope with the Minimal strategy sets none.

## Live checks (on this project, scratch folder removed afterwards)

| Check | Result |
|---|---|
| `report --html`, time | 0.234 s total |
| `report --html`, size | 118,439 bytes |
| Two runs | byte-identical page and text (`cmp`) |
| Text output against released 1.8.0 (`git archive HEAD`) | byte-identical |
| `<link`, `<img`, `http`, `<iframe`, `@import`, `url(` in the page | 0 each |
| Inline `on...=` attributes | 0 |
| `<script>` blocks | 1 |
| `combine --html` (two exports, from Code Generation) | 4 charts, 1 script, no timeline, 18.5 kB, 0.03 s |

## Where the browser behaviour was checked

- The legend script (hide a series and rescale, press again to restore) ran in Node with `vm` and a small fake DOM in `test/charts.test.mjs`. That is not a DOM emulator such as jsdom, and not a real browser engine.
- No real browser engine ran the page here, so how the page looks and how clicks behave in a browser are unverified.

## Coverage report

`node --test` was run without coverage, and no floor applies.

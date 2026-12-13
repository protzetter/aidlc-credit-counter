# Smoke Test Results: v1.9.0

The published asset was downloaded with `gh release download v1.9.0`, unpacked into a scratch folder inside the project, run there, and then removed.

| Check | Expected | Result |
|---|---|---|
| Packaged version | 1.9.0 | 1.9.0 (`package.json` in the tarball) |
| `report --html` from the tarball | exit 0, page written | exit 0 |
| Charts on the page | 27 on this project (3 overview, plus a stage chart and a timeline for each of 12 intents) | 27 `<svg>` |
| Scripts | 1 | 1 |
| Outside references (`http`) | 0 | 0 |
| Page size | at most a few hundred kB | 119,266 bytes |
| Text output | headline first | "Estimated hours saved: 1274.85 h (manual 1523.60 h minus actual 248.75 h; an estimate). Adjusted: 1625.90 h saved (manual 1874.65 h)." |

The release workflow also ran its own tarball smoke test before publishing, and it passed.

The tool has no `--version` option. A first attempt that called it stopped with "Unknown action", so the version was read from the packaged `package.json` instead.

Not done: the page was not opened in a real browser.

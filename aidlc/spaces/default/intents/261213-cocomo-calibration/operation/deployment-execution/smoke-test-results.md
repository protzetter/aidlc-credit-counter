# Smoke Test Results: v1.11.0

The published asset was downloaded with `gh release download v1.11.0`, unpacked into a scratch folder inside the project, run there, and then removed.

| Check | Expected | Result |
|---|---|---|
| Packaged version | 1.11.0 | 1.11.0 (`package.json` in the tarball) |
| `calibrate` (preview, no `--yes`) from the tarball | exit 0, table per scope | exit 0 |
| Factors in the preview | one per scope with intents that have lines | bugfix 6.580 (2 intents), express 0.244 (10 intents, 10,976 lines, 9.0 lines/h), refactor 0.154 (1 intent) |

The release workflow also ran its own tarball smoke test before publishing, and it passed.

The express factor rose from 0.238 to 0.244 over the day as this intent's own lines joined the fit (assumption A1: intents still in progress count).

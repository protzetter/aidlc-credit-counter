# Smoke Test Results

The smoke test from the earlier work's `deployment-strategy.md`, run locally on this machine (Node 22.22.3). It was run twice in this intent: for 1.1.0 (before the table change) and, after the person asked for a grouped table with subtotals, for 1.2.0. The same test runs again in the release workflow on GitHub once the tag is pushed; that run has not happened yet.

## Version 1.2.0 (the release this stage ends with)

| Check | Command | Result |
|---|---|---|
| Package version matches the tag | `test "v$(node -p ...version)" = "v1.2.0"` | OK |
| Tests | `npm test --prefix aidlc-stage-credits` | 56 of 56 pass |
| Pack | `npm pack ./aidlc-stage-credits --pack-destination .smoke-release` | `aidlc-stage-credits-1.2.0.tgz` |
| Install the tarball into an empty folder | `npm install --prefix .smoke-release ./.smoke-release/aidlc-stage-credits-1.2.0.tgz` | added 1 package, 0 vulnerabilities |
| Installed command runs | `.smoke-release/node_modules/.bin/aidlc-stage-credits --help` | exit 0; usage lists `report [--intent <name>]...`, `export` and `combine` |

**Verdict:** pass. The scratch folder `.smoke-release` was removed afterwards.

## Version 1.1.0 (earlier in this stage)

The same five checks passed for 1.1.0 (53 of 53 tests then). That version, commit `482326e` and the tag `v1.1.0` were pushed to GitHub by the person before the table change was made, so 1.1.0 stays as released and the table change ships as 1.2.0.

## Real-Data Check (beyond the smoke test)

- `aidlc-stage-credits` from the project root: 3 intents, 66 credit records, TOTAL 392.105 = subtotals 61.438 + 204.531 + 103.002 plus "outside any stage" 23.134; `--intent` narrowing and the unknown-intent message behave as designed (see Build and Test).

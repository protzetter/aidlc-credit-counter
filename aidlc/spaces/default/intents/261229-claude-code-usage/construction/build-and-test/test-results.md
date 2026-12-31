# Test Results

Run on 2026-12-30 from the workspace root, after Code Generation was approved.

## Build

| Command | Exit code | Result |
|---------|-----------|--------|
| `npm run build --prefix aidlc-stage-credits/dashboard` | 0 | Vite 8.4.6 built 21 modules in 120 ms: `dist/app.css` 16.72 kB, `dist/app.js` 245.68 kB. It rewrote the committed bundle with the same source. |
| `node aidlc-stage-credits/bin/aidlc-stage-credits.mjs --help` | 0 | Usage text printed. |

## Tests

Command of record (it runs every test file that each narrower command in `unit-test-instructions.md` lists, so those subset commands were not run again on their own):

```
node --test aidlc-stage-credits/test/*.test.mjs aidlc-stage-credits/dashboard/test/*.test.mjs
```

| Total | Passed | Failed | Skipped | Duration |
|-------|--------|--------|---------|----------|
| 345 | 345 | 0 | 0 | about 2.0 s |

The suite before the change had 279 passing tests, so 66 are new net of expectations updated on purpose. The same command ran green twice in this stage run (once after Code Generation, once here after the rebuild).

Notable results: the generated 100 MB folder read (NFR6) took 0.8 seconds against a 10 second target; the exact-figures tests against the hand-made `expected.json` (NFR1) pass.

## Coverage report

No coverage tool is configured in the package, and the `refactor` scope adds no coverage floor, so no line-coverage figure exists. Coverage of requirements is shown by `cross-unit-traceability.md` (every requirement is traced to a file) and the integration map in `integration-test-instructions.md`.

## Other checks

| Check | Command | Result |
|-------|---------|--------|
| No network use in the source | `grep -rnE "from 'node:(http\|https\|net\|dns\|tls\|dgram)'\|require\('(http\|https\|net)'\)\|fetch\(\|XMLHttpRequest" aidlc-stage-credits/src aidlc-stage-credits/bin` | No match (exit 1) |
| No runtime dependencies | `grep -n -A8 "ependencies" aidlc-stage-credits/package.json` | No match (exit 1): the tool package has no dependencies block |
| New modules never write files | `grep -nE "writeFile\|appendFile\|mkdir\|rmSync\|unlink\|rename"` on `src/usage.mjs`, `src/claude.mjs`, `src/prices.mjs` | No match (exit 1) |
| Requirement coverage | `aidlc engine sensor-traceability --stage build-and-test` | pass: true, no uncovered ID (28 requirement IDs and 6 non-functional IDs) |

## Failures

None. No loop-back was needed, so there is no `## Loop-Back Log`.

## Where behaviour was checked

- The dashboard's models control and labels were checked by the model and frame tests, which run in Node and render the page text; no real browser engine ran them. They are integration evidence, not browser evidence.
- The Claude Code `Write`, `Edit` and `MultiEdit` call shape was checked only on hand-made records.
- The command was not run against a real Claude Code session.

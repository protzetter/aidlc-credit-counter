# Build Instructions

## Dependencies

None. The package has no runtime or development dependencies. Node 22 or later is required.

## Environment

No environment variables or services. Tests write small fixtures and HTML files to a temporary folder inside the test run and remove it. No network and no real assistant are used.

## Build

There is no compile step; the package ships its `.mjs` sources as they are. This change adds `src/html.mjs` and the `--html` and `--force` options of `report` and `combine`.

## Build verification

```
node --version
npm pack ./aidlc-stage-credits --dry-run
```

Expected: Node 22 or later; `aidlc-stage-credits@1.8.0`, 17 files (one more than 1.7.2: `src/html.mjs`), no tarball left behind.

## Troubleshooting

- On Node 22, quote the test glob (`"aidlc-stage-credits/test/*.test.mjs"`) so Node expands it, not the shell. Inside the package, `npm test` runs `node --test test/*.test.mjs`.
- `report --html <file>` or `combine --html <file>` refuses to replace an existing file unless `--force` is given; the text report is still printed, the message goes to standard error and the exit code is 1.
- A folder that does not exist, or a path that cannot be written, gives a message and exit code 1; nothing is written.
- The HTML page is plain: no script and no outside resource, so it opens offline in any browser.

## Sources

- `code-generation-plan`: `aidlc/spaces/default/intents/261206-html-report/construction/code-generation/code-generation-plan.md` (the nine steps and the Testing Contract)
- `unit-test-instructions`: `aidlc/spaces/default/intents/261206-html-report/construction/code-generation/unit-test-instructions.md` (the test commands run in this stage)
- `code-summary`: `aidlc/spaces/default/intents/261206-html-report/construction/code-generation/code-summary.md` (what was changed)

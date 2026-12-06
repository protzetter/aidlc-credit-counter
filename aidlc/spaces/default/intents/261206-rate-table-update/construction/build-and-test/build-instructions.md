# Build Instructions

## Dependencies

None. The package has no runtime or development dependencies. Node 22 or later is required.

## Environment

No environment variables or services. Tests write small fixtures to a temporary folder inside the test run and remove it. No network and no real assistant are used.

## Build

There is no compile step; the package ships its `.mjs` sources as they are. This change edits constants in `src/rates.mjs`.

## Build verification

```
node --version
npm pack ./aidlc-stage-credits --dry-run
```

Expected: Node 22 or later; `aidlc-stage-credits@1.7.1`, 16 files (the same files as 1.7.0), no tarball left behind.

## Troubleshooting

- On Node 22, quote the test glob (`"aidlc-stage-credits/test/*.test.mjs"`) so Node expands it, not the shell. Inside the package, `npm test` runs `node --test test/*.test.mjs`.
- A project in which `aidlc/stage-credits-rates.json` exists (or a run with `--rates-file`) does not use the built-in table, so the new built-in hours change nothing there until that file is removed.
- `combine` recomputes manual hours from the rates in effect on the machine that runs it, so combining exports gives the new hours for all of them when no rates file is in use.

## Sources

- `code-generation-plan`: `aidlc/spaces/default/intents/261206-rate-table-update/construction/code-generation/code-generation-plan.md` (the five steps and the Testing Contract)
- `unit-test-instructions`: `aidlc/spaces/default/intents/261206-rate-table-update/construction/code-generation/unit-test-instructions.md` (the test commands run in this stage)
- `code-summary`: `aidlc/spaces/default/intents/261206-rate-table-update/construction/code-generation/code-summary.md` (what was changed)

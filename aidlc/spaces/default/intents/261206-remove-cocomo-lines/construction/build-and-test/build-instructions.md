# Build Instructions

## Dependencies

None. The package has no runtime or development dependencies. Node 22 or later is required.

## Environment

No environment variables or services. Tests write small fixtures to a temporary folder inside the test run and remove it. No network and no real assistant are used.

## Build

There is no compile step; the package ships its `.mjs` sources as they are. This change removes printed lines and the counters behind them in `src/intents.mjs` and `src/actions.mjs`.

## Build verification

```
node --version
npm pack ./aidlc-stage-credits --dry-run
```

Expected: Node 22 or later; `aidlc-stage-credits@1.7.2`, 16 files (the same files as 1.7.1), no tarball left behind.

## Troubleshooting

- On Node 22, quote the test glob (`"aidlc-stage-credits/test/*.test.mjs"`) so Node expands it, not the shell. Inside the package, `npm test` runs `node --test test/*.test.mjs`.
- `report`, `export` and `combine` print no `cocomo h:` line from 1.7.2. The figure is in the `cocomo h` column and on the subtotal, total and team-total rows; a stage with no lines shows `n/a`.
- The `cocomo_hours` field of an export file (format 5) is unchanged.

## Sources

- `code-generation-plan`: `aidlc/spaces/default/intents/261206-remove-cocomo-lines/construction/code-generation/code-generation-plan.md` (the five steps and the Testing Contract)
- `unit-test-instructions`: `aidlc/spaces/default/intents/261206-remove-cocomo-lines/construction/code-generation/unit-test-instructions.md` (the test commands run in this stage)
- `code-summary`: `aidlc/spaces/default/intents/261206-remove-cocomo-lines/construction/code-generation/code-summary.md` (what was changed)

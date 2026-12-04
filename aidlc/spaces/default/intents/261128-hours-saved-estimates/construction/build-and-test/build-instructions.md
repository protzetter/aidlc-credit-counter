# Build Instructions

## Dependencies

None. The package has no runtime or development dependencies. Node 22 or later is required.

## Environment

No environment variables or services. Tests write small fixtures to a temporary folder inside the test run and remove it.

## Build

There is no compile step; the package ships its `.mjs` sources as they are.

## Build verification

```
node --version
npm pack ./aidlc-stage-credits --dry-run
```

Expected: Node 22 or later; `aidlc-stage-credits@1.3.0`, 11 files, no tarball left behind.

## Troubleshooting

- On Node 22, quote the test glob (`"aidlc-stage-credits/test/*.test.mjs"`) so Node expands it, not the shell.
- A `--rates-file` that is missing, not JSON, or misshapen stops the command with a message naming the file, scope and stage.

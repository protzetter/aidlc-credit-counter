# Build Instructions

## Dependencies

None. The package has no runtime or development dependencies. Node 22 or later is required. The assistant program that `adjust` starts (for example `kiro-cli` or `claude`) is not a dependency of the package; it is only needed when a person runs `adjust --yes`.

## Environment

No environment variables or services. Tests write small fixtures to a temporary folder inside the test run and remove it. The tests that cover `adjust` start `test/fake-assistant.mjs` with the same Node that runs the tests; no real assistant and no network are used.

## Build

There is no compile step; the package ships its `.mjs` sources as they are.

## Build verification

```
node --version
npm pack ./aidlc-stage-credits --dry-run
```

Expected: Node 22 or later; `aidlc-stage-credits@1.6.0`, 15 files (the new one is `src/assistant.mjs`; `src/changes.mjs` from earlier work is included), no tarball left behind.

## Troubleshooting

- On Node 22, quote the test glob (`"aidlc-stage-credits/test/*.test.mjs"`) so Node expands it, not the shell. Inside the package, `npm test` runs `node --test test/*.test.mjs`, which leaves `test/fake-assistant.mjs` out of the test files.
- `adjust` with no assistant set refuses and says how to set one: `--assistant <command>` or an `assistant` entry in the rates file.
- `adjust` without `--yes` only prints what would be sent and writes nothing.
- An existing adjustments file that is not valid stops `adjust` before the assistant starts; fix or remove the file named in the message.
- A rates file that holds only `assistant` keeps the built-in rates; one with scopes replaces them.

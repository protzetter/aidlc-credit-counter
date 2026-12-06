# Build Instructions

## Dependencies

None. The package has no runtime or development dependencies. Node 22 or later is required.

## Environment

No environment variables or services. Tests write small fixtures (rates files, audit text, export files and session records with file-write tool calls) to a temporary folder inside the test run and remove it. No network and no real assistant are used.

## Build

There is no compile step; the package ships its `.mjs` sources as they are.

## Build verification

```
node --version
npm pack ./aidlc-stage-credits --dry-run
```

Expected: Node 22 or later; `aidlc-stage-credits@1.7.0`, 16 files (the new one is `src/cocomo.mjs`), no tarball left behind.

## Troubleshooting

- On Node 22, quote the test glob (`"aidlc-stage-credits/test/*.test.mjs"`) so Node expands it, not the shell. Inside the package, `npm test` runs `node --test test/*.test.mjs`, which leaves `test/fake-assistant.mjs` out of the test files.
- A rates file with a bad `cocomo` block stops `report` and `export` with a message that names the file and the field (an unknown key, name or rating, a rating the model has no value for, or a number that is not above zero); fix the block or remove it to use the defaults.
- `cocomo h` shows `n/a` for a stage with no lines written outside `aidlc`, `.kiro` and `.git`, and for every stage when no Kiro session is found for the project.
- A rates file that holds only a `cocomo` block keeps the built-in hours rates; one with scopes replaces them.
- `cocomo h` is computed once per intent on the total lines of its stages that have lines, and each stage shows its share; `combine` shows it only from v5 export files (the stored shares); older files show `n/a`.

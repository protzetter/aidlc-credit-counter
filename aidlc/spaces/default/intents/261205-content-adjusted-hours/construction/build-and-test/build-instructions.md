# Build Instructions: aidlc-stage-credits 1.5.0

## Dependencies

- Node.js 22 or newer (checked here on 22.22.3). Git on the PATH for the `artifacts` action and its tests.
- No packages to install: `package.json` lists no `dependencies` and no `devDependencies`.

## Environment

- No environment variables, config files or local services.
- Optional project files the tool reads: `aidlc/stage-credits-rates.json` and `aidlc/stage-credits-adjustments.json`.

## Build

Plain ES modules; there is no compile, bundle or transpile step. The build check is a syntax check of every source file, run from the workspace root:

```
for f in aidlc-stage-credits/src/*.mjs aidlc-stage-credits/bin/*.mjs; do node --check "$f" || echo "FAIL $f"; done
```

Pass: no `FAIL` line.

## Verification

- Full test suite, run the way the package script and CI (`.github/workflows/test.yml`) run it:

  ```
  npm --prefix aidlc-stage-credits test
  ```

  Equivalent from the workspace root: `node --test "aidlc-stage-credits/test/*.test.mjs"`.
- Smoke runs on this project: `node aidlc-stage-credits/bin/aidlc-stage-credits.mjs --help`, `... --intent <name>`, `... artifacts`.

## Troubleshooting

- `node --test aidlc-stage-credits/test/` fails on Node 22 with `Cannot find module '.../aidlc-stage-credits/test'`: Node takes a bare folder argument as a module to load. Use one of the two full-suite commands above.
- `artifacts` warns that git is not available: the project is not a git repository or git is missing; the stage files are still listed.

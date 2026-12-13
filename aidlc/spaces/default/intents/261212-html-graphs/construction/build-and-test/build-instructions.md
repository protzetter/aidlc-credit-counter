# Build Instructions: aidlc-stage-credits 1.9.0 (graphs on the HTML pages)

## Prerequisites

- Node.js 22 or later (checked here with v22.22.3).
- No dependencies to install: the package has none, and the graphs are built with plain strings.

## Environment

- No environment variables, config files or local services are needed.
- The live checks below run inside this project, on its own `aidlc/` audit records.

## Build

The package is plain ES modules and has no compile or bundle step. The package check is the build:

```
npm pack ./aidlc-stage-credits --dry-run
```

Expected: `aidlc-stage-credits@1.9.0`, 18 files, including the new `src/charts.mjs`.

## Build verification

```
node --test "aidlc-stage-credits/test/*.test.mjs"
node aidlc-stage-credits/bin/aidlc-stage-credits.mjs --html <scratch>/report.html
```

The first command should end with every test passing. The second should exit 0 and write one page.

## Troubleshooting

- `--html` refuses an existing file unless you give `--force`.
- A `node --test` run that starts while a file is still being written can show a stale failure. Run it again once the edits are saved.

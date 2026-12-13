# Build Instructions: aidlc-stage-credits 1.10.0 (hours explanation)

## Prerequisites

- Node.js 22 or later (checked here with v22.22.3).
- No dependencies to install.

## Environment

- No environment variables, config files or local services are needed.
- The live checks run inside this project, on its own `aidlc/` audit records.

## Build

The package is plain ES modules with no compile or bundle step. The package check is the build:

```
npm pack ./aidlc-stage-credits --dry-run
```

Expected: `aidlc-stage-credits@1.10.0`, 19 files, including the new `src/explain.mjs`.

## Build verification

```
node --test "aidlc-stage-credits/test/*.test.mjs"
node aidlc-stage-credits/bin/aidlc-stage-credits.mjs
```

The second command should end with "How the hours are worked out:" and one input line per intent.

## Troubleshooting

- An intent whose stage is still open can show `lines: none`. Its writes count once the stage closes, because an open window ends at the audit log's last event.
- `--html` refuses an existing file unless you give `--force`.

# Build Instructions: aidlc-stage-credits 1.11.0 (COCOMO calibration)

## Prerequisites

- Node.js 22 or later (checked here with v22.22.3).
- No dependencies to install.

## Environment

- No environment variables or services are needed.
- `calibrate --yes` writes the rates file in effect: `--rates-file`, else `aidlc/stage-credits-rates.json`. Use a scratch copy and `--rates-file` when trying it out.

## Build

The package is plain ES modules with no compile step. The package check is the build:

```
npm pack ./aidlc-stage-credits --dry-run
```

Expected: `aidlc-stage-credits@1.11.0`, 19 files.

## Build verification

```
node --test "aidlc-stage-credits/test/*.test.mjs"
node aidlc-stage-credits/bin/aidlc-stage-credits.mjs calibrate
```

The second command shows the factors per scope and writes nothing.

## Troubleshooting

- `Rates file <file>: cocomo.factors.<scope> must be a number above zero.`: fix the value. The command prints no figures until it is fixed.
- `calibrate` exits 1 with "nothing can be calibrated" when no intent has both lines and manual hours above zero.

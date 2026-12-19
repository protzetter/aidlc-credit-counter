# Build Instructions

## Prerequisites

- Node.js 22 or newer (`node --version`; this run used v22.22.3).
- Network access once, to install the dashboard's build tools from the npm registry.
- The command-line tool needs no install and has no dependencies.

## Dependency installation

Only the dashboard project has dependencies (React, React DOM, Vite, the Vite React plugin). From the workspace root:

```
npm install --prefix aidlc-stage-credits/dashboard
```

## Build

The command-line tool is plain Node ESM and has no build step. The React app is built into two committed files:

```
npm run build --prefix aidlc-stage-credits/dashboard
```

Output: `aidlc-stage-credits/dashboard/dist/app.js` (about 237.6 kB) and `aidlc-stage-credits/dashboard/dist/app.css` (about 10.3 kB). Rebuild after any change under `aidlc-stage-credits/dashboard/src/` and commit both files, because `aidlc-stage-credits dashboard` reads them at run time.

## Build verification

```
node aidlc-stage-credits/bin/aidlc-stage-credits.mjs dashboard dashboard.html --force
```

Expected: `Dashboard written to dashboard.html: <n> intents.` and exit code 0. Open `dashboard.html` in a browser from disk.

## Troubleshooting

- `The dashboard app files are missing`: run the install and build commands above.
- `dashboard.html exists; use --force to replace it.`: add `--force`.
- `No Kiro data found` or `No Kiro sessions found`: the command reads the same sources as `report`; run it inside a project that has Kiro sessions in `~/.kiro/sessions`.
- Build tools missing after a fresh clone: `node_modules/` is not committed (it is in `.gitignore`); run the install command.

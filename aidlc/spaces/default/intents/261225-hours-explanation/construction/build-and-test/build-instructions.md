# Build Instructions

## Prerequisites

- Node.js 22 or newer (`node --version`).
- The command-line tool has no dependencies and no build step.
- The dashboard app needs its dev tools once (React, Vite). They are already installed in this project.

## Dependency installation

Only if `aidlc-stage-credits/dashboard/node_modules` is missing:

```
npm install --prefix aidlc-stage-credits/dashboard
```

## Build

The React app is built into two committed files. Rebuild after any change under `aidlc-stage-credits/dashboard/src/`:

```
npm run build --prefix aidlc-stage-credits/dashboard
```

Output: `aidlc-stage-credits/dashboard/dist/app.js` (about 245.9 kB) and `aidlc-stage-credits/dashboard/dist/app.css` (about 16.5 kB). Both are committed, because `aidlc-stage-credits dashboard` reads them at run time.

## Build verification

```
node aidlc-stage-credits/bin/aidlc-stage-credits.mjs report
node aidlc-stage-credits/bin/aidlc-stage-credits.mjs dashboard dashboard.html --force
```

Expected: the report ends with the block "How the hours are worked out" with five headings and the hours table; the dashboard command prints `Dashboard written to dashboard.html: <n> intents.` and exits 0.

## Troubleshooting

- `The dashboard app files are missing`: run the install and build commands above.
- A test about line width of the block fails: a scope or stage name did not wrap; check `wrapItem` in `src/explain.mjs`.
- A pinned string fails after a wording change: the words live in `src/labels.mjs` and `src/explain.mjs`; update the test and list the change in `code-summary.md`.

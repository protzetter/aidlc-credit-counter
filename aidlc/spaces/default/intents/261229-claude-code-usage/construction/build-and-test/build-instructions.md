# Build Instructions

Package: `aidlc-stage-credits/` version 1.16.0. The command-line tool is plain Node 22 with no dependencies, so it has no build step. Only the dashboard app is built, and its output is committed.

Inputs: the approved `code-generation-plan.md` (its Step 23 names the two dashboard commands below), `unit-test-instructions.md` (the test commands), and `code-summary.md` (what changed).

## Dependency installation

- Command-line tool: none. It needs Node 22 or newer (`engines` in `package.json`).
- Dashboard app (only when you change `dashboard/src/`): `npm install --prefix aidlc-stage-credits/dashboard`. It installs React, React DOM, Vite and the React plugin, used only to build.

## Environment setup

- No environment variables, services or configuration files are needed.
- Usage is read from the Kiro sessions folder (`~/.kiro/sessions`) and the Claude Code sessions folder (`~/.claude/projects`), both named only in `bin/aidlc-stage-credits.mjs`. Tests never use them; they pass temporary folders.
- Optional: `aidlc/stage-credits-rates.json` in a project (hours table, `money`, `cocomo`, and the new `prices` key).

## Build commands

```
npm run build --prefix aidlc-stage-credits/dashboard
```

It writes `aidlc-stage-credits/dashboard/dist/app.js` and `app.css`, which the `dashboard` command embeds in its page. Run from the workspace root.

## Build verification

1. The build prints `built in <n>ms` and the two output files, and exits 0.
2. `node aidlc-stage-credits/bin/aidlc-stage-credits.mjs --help` prints the usage text and exits 0.
3. Run the full test suite (see `test-results.md`): `node --test aidlc-stage-credits/test/*.test.mjs aidlc-stage-credits/dashboard/test/*.test.mjs`. The dashboard tests fail with "The dashboard app is not built" when `dist/` is missing.

## Troubleshooting

- "The dashboard app is not built: dashboard/dist/<file> is missing": run the two npm commands above.
- A dashboard test fails after changing `dashboard/src/`: rebuild first, because the tests read the committed bundle.
- A test about the 100 MB read fails on a slow machine: the target is 10 seconds on a normal laptop; check for a busy disk before changing anything. The target is never to be raised to make the test pass.
- Built-in prices look out of date: edit the table in `src/prices.mjs` (and the as-of date), or set a `prices` entry in the rates file; see the README.

# Dependencies
## Third-party packages
- CLI package (`aidlc-stage-credits/package.json`): none. README, SKILL.md and an earlier test assert "no dependencies" and no network calls in `src` and `bin`.
- Dashboard package (`aidlc-stage-credits/dashboard/package.json`, separate): `react` ^19.0.0, `react-dom` ^19.0.0; dev: `@vitejs/plugin-react` ^6.4.0, `vite` ^8.4.6 (manifest read this run; the earlier store listed ^4.3.4 and ^6.0.0). Only the built `dist/app.js` and `app.css` are used at run time; `dashboard/node_modules` was not scanned and `dist/` was not opened.
## Node built-ins and tools
node:fs, node:os, node:path (project, rates, actions, cli, bin, dashboard, progress); node:child_process (project: `execFileSync git log`, fixed arguments, no shell; assistant: `spawnSync`, `shell: false`); node:test, node:assert/strict (tests). Runtime tools: the `git` binary (missing git gives a warning) and, for `adjust` only, the assistant program the person names.
## Internal
`bin -> cli -> actions -> project, exportfile, lib, intents, rates, labels, cocomo, complexity, adjust, assistant, changes, explain, dashboard, progress, html, charts`; `project -> lib, rates, adjust, changes`; `progress -> project`; `dashboard -> lib, rates`; `exportfile -> lib`; `intents -> lib, rates, adjust, labels, cocomo, changes, html, charts`; `explain -> adjust, cocomo, complexity, html, labels, rates`; `assistant -> adjust`; `rates -> complexity, cocomo`; `charts -> html`. No cycles noticed (`project -> rates` and `progress -> project` do not close one). `lib.mjs` imports nothing, so the usage parser and the window parser sit at the bottom of the graph.
## External data contracts (runtime dependencies, not packages)
- Kiro session records under `~/.kiro/sessions` (format not documented by Kiro); see api-documentation.md. No guard checks the record shape: a change gives silent zeros.
- AI-DLC layout, audit format and `aidlc-state.md` stage lines, owned by AI-DLC. Stage names in `rates.mjs` mirror the AI-DLC stage graph.
- Optional `aidlc/stage-credits-rates.json` and `aidlc/stage-credits-adjustments.json` in the user's project (owned by this tool); optional `PRODUCT.md` for the dashboard description.
- Committed `dashboard/dist/app.js` and `app.css`: `runDashboard` fails without them; they are rebuilt from `dashboard/src` by `npm run build --prefix aidlc-stage-credits/dashboard`.
- Published COCOMO II.2000 value tables in `cocomo.mjs` (repeated in README.md).
- No Claude Code dependency exists in the code: no path, parser or price table for it appears in `src`, `bin` or `dashboard/src`.

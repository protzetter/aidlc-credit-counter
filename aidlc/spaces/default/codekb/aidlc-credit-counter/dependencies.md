# Dependencies
## Third-party packages
- CLI package (`aidlc-stage-credits/package.json`): none. README, SKILL.md and an earlier test assert "no dependencies" and no network calls in `src` and `bin`.
- Dashboard package (`aidlc-stage-credits/dashboard/package.json`, separate): `react` ^19.0.0, `react-dom` ^19.0.0; dev: `@vitejs/plugin-react` ^4.3.4, `vite` ^6.0.0. Only the built `dist/app.js` and `app.css` are used at run time; `dashboard/node_modules` was not scanned.
## Node built-ins and tools
node:fs, node:os, node:path (project, rates, actions, cli, bin, dashboard, progress); node:child_process (project: `execFileSync git log`, fixed arguments, no shell; assistant: `spawnSync`, `shell: false`); node:test, node:assert/strict (tests). Runtime tools: the `git` binary (missing git gives a warning) and, for `adjust` only, the assistant program the person names.
## Internal
`bin -> cli -> actions -> project, exportfile, lib, intents, rates, cocomo, complexity, adjust, assistant, changes, explain, dashboard, progress, html, charts`; `project -> lib, rates, adjust, changes`; `progress -> project`; `dashboard -> lib`; `exportfile -> lib`; `intents -> lib, rates, adjust, cocomo, changes, html, charts`; `explain -> adjust, cocomo, complexity, html`; `assistant -> adjust`; `rates -> complexity, cocomo`. No cycles noticed (`project -> rates` and `progress -> project` do not close one).
## External data contracts (runtime dependencies, not packages)
- Kiro session records under `~/.kiro/sessions` (format not documented by Kiro); see api-documentation.md.
- AI-DLC layout, audit format and `aidlc-state.md` stage lines, owned by AI-DLC. Stage names in `rates.mjs` mirror the AI-DLC stage graph.
- Optional `aidlc/stage-credits-rates.json` and `aidlc/stage-credits-adjustments.json` in the user's project (owned by this tool).
- Committed `dashboard/dist/app.js` and `app.css`: `runDashboard` fails without them; they are rebuilt from `dashboard/src` by `npm run build --prefix aidlc-stage-credits/dashboard`.
- Published COCOMO II.2000 value tables in `cocomo.mjs` (repeated in README.md).

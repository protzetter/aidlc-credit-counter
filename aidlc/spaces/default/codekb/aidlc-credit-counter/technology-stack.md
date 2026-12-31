# Technology Stack
| Item | Value | Note |
|---|---|---|
| Language | JavaScript (ES modules, `.mjs`; JSX in the dashboard app) | `"type": "module"` |
| Runtime | Node.js >= 22 | `engines.node` in package.json; CI uses Node 22 |
| Test | `node:test`, `node:assert/strict` | `npm test` = `node --test test/*.test.mjs dashboard/test/*.test.mjs`; 24 test files plus `fake-assistant.mjs` in `test/`, 2 in `dashboard/test/`; no coverage tool; nothing run |
| Build | CLI: none. Dashboard: Vite ^8.4.6 (`npm run build --prefix aidlc-stage-credits/dashboard`) | library build, iife, fixed names `app.js` and `app.css`; `dist/` is committed |
| Front-end | React ^19.0.0 and react-dom ^19.0.0 (dashboard app); `@vitejs/plugin-react` ^6.4.0 and `vite` ^8.4.6 (dev) | the `report --html` and `combine --html` pages are static string templates (`html.mjs`, `charts.mjs`, `intents.mjs`) |
| Lint/format | none found | |
| CI | GitHub Actions `test.yml` (tests on push and pull request), `release.yml` (tag `v*`, version check, tests, approved `release` job running `npm pack`) | `.github/dependabot.yml` also present |
| Runtime packages of the CLI | none | the page uses inline CSS, SVG and scripts, no outside resource |
| Package version | 1.15.1 (CLI and dashboard package) | `private: true`; `files`: bin, src, dashboard/dist, SKILL.md, README.md |
| Estimation model | COCOMO II.2000 Post-Architecture (`cocomo.mjs`) | A 2.94, nominal ratings, 152 hours per person-month; per-scope `factors`, `lines` mode |
| Money | optional `money` entry of the rates file | `hourly_rate`, `credit_cost` (default 0.02 US dollars per Kiro credit), `currency`; shown on the dashboard only |
| Data sources | Kiro session files (`~/.kiro/sessions`), AI-DLC audit markdown, `aidlc-state.md`, `intents.json`, `traceability.json`, `PRODUCT.md`, git history, optional rates and adjustments JSON | local files and the local git binary only |
| Version control | git (head `b4de915`) | |
Dependency detail: dependencies.md.

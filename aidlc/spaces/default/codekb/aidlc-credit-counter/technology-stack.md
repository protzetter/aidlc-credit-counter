# Technology Stack
| Item | Value | Note |
|---|---|---|
| Language | JavaScript (ES modules, `.mjs`; JSX in the dashboard app) | `"type": "module"` |
| Runtime | Node.js >= 22 | `engines.node` in package.json |
| Test | `node:test`, `node:assert/strict` | `npm test` = `node --test test/*.test.mjs dashboard/test/*.test.mjs`; 20 test files plus `fake-assistant.mjs`; no coverage tool; nothing run |
| Build | CLI: none. Dashboard: Vite 6 (`npm run build --prefix aidlc-stage-credits/dashboard`) | `dist/app.js` and `dist/app.css` are committed |
| Front-end | React ^19.0.0 and react-dom ^19.0.0 (dashboard app); `@vitejs/plugin-react` ^4.3.4 and `vite` ^6.0.0 (dev) | the `report --html` and `combine --html` pages are still static string templates (`html.mjs`, `charts.mjs`, `intents.mjs`) |
| Lint/format | none found | |
| CI | GitHub Actions `test.yml`, `release.yml` | file names only |
| Runtime packages of the CLI | none | the page uses inline CSS, SVG and scripts, no outside resource |
| Package version | 1.13.1 | `private: true`; `files`: bin, src, dashboard/dist, SKILL.md, README.md |
| Estimation model | COCOMO II.2000 Post-Architecture (`cocomo.mjs`) | A 2.94, nominal ratings, 152 hours per person-month; per-scope `factors`, `lines` mode |
| Data sources | Kiro session files, AI-DLC audit markdown, `aidlc-state.md`, `intents.json`, `traceability.json`, git history, optional rates and adjustments JSON | local files and the local git binary only |
| Version control | git (head `3a7e99a`) | |
Dependency detail: dependencies.md.

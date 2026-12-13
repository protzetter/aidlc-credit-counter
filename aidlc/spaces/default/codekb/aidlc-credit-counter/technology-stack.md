# Technology Stack
| Item | Value | Note |
|---|---|---|
| Language | JavaScript (ES modules, `.mjs`) | `"type": "module"` |
| Runtime | Node.js >= 22 | `engines.node` in package.json; CI uses Node 22 |
| Test | `node:test`, `node:assert/strict` | built in; `npm test` = `node --test test/*.test.mjs`; 16 test files plus `fake-assistant.mjs` (counts per file not re-verified this run); no coverage tool |
| Build | none | |
| Lint/format | none found | |
| CI | GitHub Actions: `.github/workflows/test.yml` (push and pull request, `npm test` on Node 22), `release.yml` (tag `v*`: tag equals package version, `npm test`, `npm pack`); not re-read this run | |
| Third-party packages | none | no lockfile, no `node_modules`; the HTML page uses inline CSS, inline SVG and one inline script, no library or outside resource |
| Package version | 1.9.0 | `files`: bin, src, SKILL.md, README.md |
| Estimation model | COCOMO II.2000 Post-Architecture, built in (`cocomo.mjs`) | A 2.94, nominal ratings, 152 h per person-month |
| Data sources | Kiro session files (`~/.kiro/sessions`: credits and file-write tool calls), AI-DLC audit markdown, `intents.json`, `traceability.json`, git history, optional rates JSON, optional adjustments JSON | local files and the local git binary only |
| Version control | git (head `b25269f`) | |
Dependency detail: dependencies.md.

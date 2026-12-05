# Technology Stack
| Item | Value | Note |
|---|---|---|
| Language | JavaScript (ES modules, `.mjs`) | `"type": "module"` |
| Runtime | Node.js >= 22 | `engines.node` in package.json; CI uses Node 22 |
| Test | `node:test`, `node:assert/strict` | built in; `npm test` = `node --test`; 79 cases; no coverage tool |
| Build | none | |
| Lint/format | none found | |
| CI | GitHub Actions: `.github/workflows/test.yml` (npm test on Node 22), `release.yml` (not scanned) | |
| Third-party packages | none | no lockfile, no `node_modules`; no LLM client present |
| Package version | 1.4.0 | cli.test.mjs compares `toolVersion()` with package.json |
| Data sources | Kiro session files (`~/.kiro/sessions`), AI-DLC audit markdown, `intents.json` (`dirName`, `scope`), `requirements-analysis/traceability.json` (`ids`), optional rates JSON | local files only |
| Version control | git (head `5dddda6`) | |
Dependency detail: dependencies.md.

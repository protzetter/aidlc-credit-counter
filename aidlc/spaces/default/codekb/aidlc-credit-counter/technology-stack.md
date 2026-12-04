# Technology Stack

| Item | Value | Note |
|---|---|---|
| Language | JavaScript (ES modules, `.mjs`) | `"type": "module"` |
| Runtime | Node.js >= 22 | `engines.node` in package.json; CI uses Node 22 |
| Test | `node:test`, `node:assert/strict` | built in; `npm test` = `node --test`; 56 cases; no coverage tool |
| Build | none | |
| Lint/format | none found | |
| CI | GitHub Actions: `.github/workflows/test.yml` (npm test on Node 22), `release.yml` (not scanned) | |
| Third-party packages | none | no lockfile, no `node_modules` |
| Package version | 1.2.0 | asserted by a test in cli.test.mjs |
| Data sources | Kiro session files (`~/.kiro/sessions`), AI-DLC audit markdown, `intents.json` (dirName only) and intent files | local files only |
| Version control | git (head `f7de3cf`) | |

Dependency detail: dependencies.md.

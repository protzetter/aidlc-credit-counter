# Technology Stack
| Item | Value | Note |
|---|---|---|
| Language | JavaScript (ES modules, `.mjs`) | `"type": "module"` |
| Runtime | Node.js >= 22 | `engines.node` in package.json; CI uses Node 22 |
| Test | `node:test`, `node:assert/strict` | built in; `npm test` = `node --test`; about 113 cases; no coverage tool |
| Build | none | |
| Lint/format | none found | |
| CI | GitHub Actions: `.github/workflows/test.yml` (npm test in aidlc-stage-credits on Node 22), `release.yml` (not opened) | |
| Third-party packages | none | no lockfile, no `node_modules`; no LLM client present |
| Package version | 1.5.0 | cli.test.mjs compares `toolVersion()` with package.json |
| Data sources | Kiro session files (`~/.kiro/sessions`: credits and file-write tool calls), AI-DLC audit markdown, `intents.json`, `traceability.json`, git history (`git log`), optional rates JSON, optional adjustments JSON | local files and the local git binary only |
| Version control | git (head `b7da7ab`; working tree has uncommitted changes in aidlc-stage-credits) | |
Dependency detail: dependencies.md.

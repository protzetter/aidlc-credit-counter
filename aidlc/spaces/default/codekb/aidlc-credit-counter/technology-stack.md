# Technology Stack
| Item | Value | Note |
|---|---|---|
| Language | JavaScript (ES modules, `.mjs`) | `"type": "module"` |
| Runtime | Node.js >= 22 | `engines.node` in package.json; CI uses Node 22 |
| Test | `node:test`, `node:assert/strict` | built in; `npm test` = `node --test test/*.test.mjs`; 138 cases in 12 files; no coverage tool |
| Build | none | |
| Lint/format | none found | |
| CI | GitHub Actions: `.github/workflows/test.yml` (push and pull request, `npm test` in aidlc-stage-credits on Node 22), `release.yml` (tag `v*`: tag equals package version, `npm test`, `npm pack` behind a `release` environment approval) | |
| Third-party packages | none | no lockfile, no `node_modules`; no LLM client (the assistant is an external program the person names) |
| Package version | 1.6.0 | cli.test.mjs compares `toolVersion()` with package.json; release.yml checks the tag |
| Data sources | Kiro session files (`~/.kiro/sessions`: credits and file-write tool calls), AI-DLC audit markdown, `intents.json`, `traceability.json`, git history (`git log`), optional rates JSON, optional adjustments JSON | local files and the local git binary only |
| Version control | git (head `e8bac01`; uncommitted edits to `src/assistant.mjs` and two assistant tests) | |
Dependency detail: dependencies.md.

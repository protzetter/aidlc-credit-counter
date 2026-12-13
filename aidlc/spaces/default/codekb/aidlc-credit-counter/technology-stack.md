# Technology Stack
| Item | Value | Note |
|---|---|---|
| Language | JavaScript (ES modules, `.mjs`) | `"type": "module"` |
| Runtime | Node.js >= 22 | `engines.node` in package.json; CI uses Node 22 |
| Test | `node:test`, `node:assert/strict` | built in; `npm test` = `node --test test/*.test.mjs`; 16 test files plus `fake-assistant.mjs` (counts per file not verified; nothing run); no coverage tool |
| Build | none | |
| Lint/format | none found | |
| CI | GitHub Actions: `.github/workflows/test.yml` (push and pull request, `npm test` on Node 22), `release.yml` (tag `v*`: tag equals package version, `npm test`, `npm pack`); not re-read this run | |
| Third-party packages | none | no lockfile, no `node_modules`; the HTML page uses inline CSS, inline SVG and one inline script, no library or outside resource |
| Package version | 1.10.0 | `files`: bin, src, SKILL.md, README.md |
| Estimation model | COCOMO II.2000 Post-Architecture, built in (`cocomo.mjs`) | A 2.94, nominal ratings (B 1.0997), 152 h per person-month; effort only (no schedule model); settings by rating name via the rates file `cocomo` block |
| Size measure | gross lines added by Kiro's `fs_write`, `str_replace`, `fs_append` calls in stage windows | `changes.mjs`; not net change, not git |
| Data sources | Kiro session files (`~/.kiro/sessions`: credits and file-write tool calls), AI-DLC audit markdown, `intents.json`, `traceability.json`, git history (file names and commit times only), optional rates JSON, optional adjustments JSON | local files and the local git binary only |
| Version control | git (head `49b8931`) | |
Dependency detail: dependencies.md.

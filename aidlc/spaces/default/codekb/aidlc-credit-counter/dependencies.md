# Dependencies
## Third-party packages
None: package.json has no `dependencies` or `devDependencies` (read this run). README, SKILL.md and an earlier test assert "no dependencies" and no network calls in `src` and `bin`. A React app would add many; keep it in a separate package so this tool stays dependency-free.
## Node built-ins and tools
node:fs, node:os, node:path (project, rates, actions, cli, bin); node:child_process (project: `execFileSync git log`, fixed arguments, no shell; assistant: `spawnSync`, `shell: false`); node:test, node:assert/strict (tests). Runtime tools: the `git` binary (missing git gives a warning, not an error) and, for `adjust` only, the assistant program the person names.
## Internal
`bin -> cli -> actions -> project, exportfile, lib, intents, rates, cocomo, complexity, adjust, assistant, changes, explain, html, charts`; `project -> lib, rates, adjust, changes`; `exportfile -> lib`; `intents -> lib, rates, adjust, cocomo, changes, html, charts`; `explain -> adjust, cocomo, complexity, html`; `assistant -> adjust`; `rates -> complexity, cocomo`. No cycles noticed.
## External data contracts (runtime dependencies, not packages)
- Kiro session records under `~/.kiro/sessions` (format not documented by Kiro); see api-documentation.md.
- AI-DLC layout and audit format, owned by AI-DLC and possibly changing with its releases. Stage names in `rates.mjs` mirror the AI-DLC stage graph and must follow it.
- Optional `aidlc/stage-credits-rates.json` and `aidlc/stage-credits-adjustments.json` in the user's project (owned by this tool).
- Published COCOMO II.2000 value tables in `cocomo.mjs` (repeated in README.md).

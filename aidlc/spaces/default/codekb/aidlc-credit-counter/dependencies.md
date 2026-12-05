# Dependencies
## Third-party packages
None (no `dependencies` or `devDependencies` in package.json). README, SKILL.md and package.json say "no dependencies"; there is no network code and no LLM client.
## Node built-ins
node:fs, node:os, node:path (project, rates, actions); node:fs (cli); node:url, node:child_process, node:test, node:assert/strict (tests).
## Internal
`bin -> cli -> actions -> project, exportfile, lib, intents, rates, complexity`; `project -> lib, rates (DEFAULT_SCOPE)`; `exportfile -> lib` (`OUTSIDE`); `intents -> lib` (`parseStageWindows`), `rates` (`DEFAULT_SCOPE`, `resolveHours`); `rates -> complexity` (`DEFAULT_LIMITS`). Tests import the module they test (`hours.test` imports rates, project, intents, exportfile, actions and cli; `complexity.test` imports complexity and project). No cycles.
## External data contracts (runtime dependencies, not packages)
- Kiro session records under `~/.kiro/sessions` (format not documented by Kiro): see api-documentation.md.
- AI-DLC layout and audit format, owned by AI-DLC and possibly changing with its releases: `aidlc/active-space`, `aidlc/spaces/<space>/intents/active-intent` (export only), `intents/intents.json` (`dirName` and `scope` read), `intents/<intent>/audit/*.md`, `intents/<intent>/inception/requirements-analysis/traceability.json` (`ids`). Built-in stage names in `rates.mjs` mirror the AI-DLC stage graph and must follow it.
- Optional `aidlc/stage-credits-rates.json` in the user's project (owned by this tool).

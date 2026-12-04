# Dependencies

## Third-party packages
None (no `dependencies` or `devDependencies` in package.json).

## Node built-ins
node:fs, node:os, node:path (project, actions); node:fs (cli); node:url, node:child_process, node:test, node:assert/strict (tests).

## Internal
`bin -> cli -> actions -> project, exportfile, lib, intents`; `project -> lib`; `exportfile -> lib` (`OUTSIDE`); `intents -> lib` (`parseStageWindows`). Tests import the module they test (`actions.test -> actions, exportfile`; `cli.test -> cli` and spawns the bin script; `credits.test`, `figures.test -> lib`; `exportfile.test -> exportfile`; `intents.test -> intents`; `project.test -> project`). No cycles.

## External data contracts (runtime dependencies, not packages)
- Kiro session records under `~/.kiro/sessions` (format not documented by Kiro): see api-documentation.md.
- AI-DLC layout and audit format, owned by AI-DLC and possibly changing with its releases: `aidlc/active-space`, `aidlc/spaces/<space>/intents/active-intent` (export only), `intents/intents.json` (`dirName` read; `scope` present but unread), `intents/<intent>/audit/*.md`.

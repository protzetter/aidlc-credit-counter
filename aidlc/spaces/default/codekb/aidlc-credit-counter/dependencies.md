# Dependencies
## Third-party packages
None (no `dependencies` or `devDependencies` in package.json). README, SKILL.md and package.json say "no dependencies"; `artifacts.test.mjs` asserts it and also asserts no network calls in `src` and `bin`. A new module must add none.
## Node built-ins and tools
node:fs, node:os, node:path (project, rates, actions), node:child_process (project: `execFileSync git log`, fixed arguments, no shell; assistant: `spawnSync`, `shell: false`), node:fs (cli), node:path (changes); node:url, node:child_process, node:test, node:assert/strict (tests). Runtime tools: the `git` binary (missing or failing git gives an `artifacts` or `adjust` warning, not an error) and, for `adjust` only, the assistant program the person names.
## Internal
`bin -> cli -> actions -> project, exportfile, lib, intents, rates, complexity, adjust, assistant, changes`; `project -> lib, rates (DEFAULT_SCOPE), adjust (PROJECT_ADJUST_FILE, parseAdjustments), changes (GIT_LOG_MARK, parseFileWrites, parseGitLog)`; `exportfile -> lib`; `intents -> lib, rates, adjust`; `assistant -> adjust`; `rates -> complexity`. Tests import the module they test. No cycles.
## External data contracts (runtime dependencies, not packages)
- Kiro session records under `~/.kiro/sessions` (format not documented by Kiro): see api-documentation.md; file-write tool names (`fs_write`, `str_replace`, `fs_append`) and `sub-executions/*.jsonl` are read for changed files and their line counts.
- AI-DLC layout and audit format, owned by AI-DLC and possibly changing with its releases (`STAGE_STARTED|COMPLETED|SKIPPED`, `intents.json`, `traceability.json`, stage folders of the record). Built-in stage names in `rates.mjs` mirror the AI-DLC stage graph and must follow it.
- Optional `aidlc/stage-credits-rates.json` and `aidlc/stage-credits-adjustments.json` in the user's project (owned by this tool; the adjustments file is written by `adjust` or by Kiro on request).

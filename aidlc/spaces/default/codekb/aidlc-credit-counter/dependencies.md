# Dependencies
## Third-party packages
None (no `dependencies` or `devDependencies` in package.json). README, SKILL.md and package.json say "no dependencies"; there is no network code and no LLM client.
## Node built-ins and tools
node:fs, node:os, node:path (project, rates, actions), node:child_process (project: `execFileSync git log`, fixed arguments, no shell), node:fs (cli), node:path (changes); node:url, node:child_process, node:test, node:assert/strict (tests). Runtime tool: the `git` binary (missing or failing git gives an `artifacts` warning, not an error).
## Internal
`bin -> cli -> actions -> project, exportfile, lib, intents, rates, complexity, adjust, changes`; `project -> lib, rates (DEFAULT_SCOPE), adjust (PROJECT_ADJUST_FILE, parseAdjustments), changes (GIT_LOG_MARK, parseFileWrites, parseGitLog)`; `exportfile -> lib`; `intents -> lib, rates`; `rates -> complexity`. Tests import the module they test. No cycles.
## External data contracts (runtime dependencies, not packages)
- Kiro session records under `~/.kiro/sessions` (format not documented by Kiro): see api-documentation.md; file-write tool names (`fs_write`, `str_replace`, `fs_append`) and `sub-executions/*.jsonl` are now read too.
- AI-DLC layout and audit format, owned by AI-DLC and possibly changing with its releases (`STAGE_STARTED|COMPLETED|SKIPPED`, `intents.json`, `traceability.json`, stage folders of the record). Built-in stage names in `rates.mjs` mirror the AI-DLC stage graph and must follow it.
- Optional `aidlc/stage-credits-rates.json` and `aidlc/stage-credits-adjustments.json` in the user's project (owned by this tool; the adjustments file is written by Kiro on request).

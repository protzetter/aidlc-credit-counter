# Dependencies
## Third-party packages
None (no `dependencies` or `devDependencies` in package.json, read in the earlier run; package.json skimmed again this run). README, SKILL.md and package.json say "no dependencies"; `artifacts.test.mjs` asserts it and no network calls in `src` and `bin`. A new module must add none; the HTML page loads no outside resource.
## Node built-ins and tools
node:fs, node:os, node:path (project, rates, actions; `actions.mjs` also uses `linkSync`, `renameSync`, `rmSync` for the HTML page), node:child_process (project: `execFileSync git log`, fixed arguments, no shell; assistant: `spawnSync`, `shell: false`), node:fs (cli), node:path (changes); node:test, node:assert/strict (tests). Runtime tools: the `git` binary (missing or failing git gives an `artifacts` or `adjust` warning, not an error) and, for `adjust` only, the assistant program the person names. The COCOMO figure needs neither git nor a network: it uses the file-write records of Kiro sessions. No `git diff` or `--numstat` call exists.
## Internal
`bin -> cli -> actions -> project, exportfile, lib, intents, rates, complexity, adjust, assistant, changes, explain, html, charts`; `project -> lib, rates, adjust, changes`; `exportfile -> lib`; `intents -> lib, rates, adjust, cocomo, changes, html, charts`; `explain -> adjust, cocomo, complexity, html`; `assistant -> adjust`; `rates -> complexity, cocomo`. Tests import the module they test. No cycles noticed.
## External data contracts (runtime dependencies, not packages)
- Kiro session records under `~/.kiro/sessions` (format not documented by Kiro): see api-documentation.md; file-write tool names (`fs_write`, `str_replace`, `fs_append`) and `sub-executions/*.jsonl` give the lines added that become the COCOMO size and the changed files.
- AI-DLC layout and audit format, owned by AI-DLC and possibly changing with its releases. Built-in stage names in `rates.mjs` mirror the AI-DLC stage graph and must follow it.
- Optional `aidlc/stage-credits-rates.json` (reserved keys `complexity`, `assistant`, `cocomo`) and `aidlc/stage-credits-adjustments.json` in the user's project (owned by this tool).
- The published COCOMO II.2000 value tables in `cocomo.mjs` (and repeated in README.md): README says to check them against the model manual.

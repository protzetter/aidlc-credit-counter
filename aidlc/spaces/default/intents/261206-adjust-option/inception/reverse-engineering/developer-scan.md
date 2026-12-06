## Developer Code Scan Results

Focused scan of `aidlc-stage-credits/` (head b7da7ab; working tree has uncommitted changes, included). Depth: Minimal.

### Scan Coverage
- **Analyzed deeply**:
  - aidlc-stage-credits/src/ (all 11 modules: actions, adjust, changes, cli, complexity, exportfile, intents, lib, project, rates; changes.mjs is untracked)
  - aidlc-stage-credits/bin/
  - aidlc-stage-credits/package.json, SKILL.md, README.md (adjust sections)
  - aidlc-stage-credits/test/ (layout and case counts; adjust, artifacts, credits, cli tests listed, not read line by line)
- **Skimmed only**:
  - aidlc-stage-credits/test/fixtures/real-sample/
  - .github/workflows/test.yml (runs `npm test` in aidlc-stage-credits on Node 22; release.yml not opened)
- **Left out**: none opened beyond the above; AI-DLC's own install and workspace were not scanned.

### Packages Found
- aidlc-stage-credits — npm package, private, v1.5.0 — JavaScript ESM (.mjs) — CLI reporting Kiro credits and estimated hours saved per AI-DLC stage; `bin` = bin/aidlc-stage-credits.mjs

### Build System
- **Type**: none (plain Node ESM, `engines.node >= 22`)
- **Config Files**: package.json (`"test": "node --test"`)
- **Build Dependencies**: none

### APIs Discovered
- CLI — src/cli.mjs `main(argv, env)` — actions `report` (default), `export <file>`, `combine <file>...`, `artifacts`; options `--intent`, `--rates-file`, `--adjust-file`, `--no-llm-adjust`, `--person`, `--force`, `--help`. Each action has its own option loop; the `pathOption` helper reads `--rates-file` and `--adjust-file`. `USAGE` lists report, export, combine, artifacts and is matched by tests.
- Module API — `runReport`, `runExport`, `runCombine`, `runArtifacts` (actions.mjs); adjust.mjs: `parseAdjustments`, `clampMultiplier`, `applyAdjustments`, constants `ADJUST_FORMAT_VERSION`, `MULTIPLIER_MIN/MAX` (0.25/4), `PROJECT_ADJUST_FILE` (`aidlc/stage-credits-adjustments.json`); changes.mjs (new): `parseFileWrites`, `projectRelative`, `changedFilesInWindows`, `parseGitLog`, `commitsBetween`, `locateChanges`, `writeSize`.
- Export file — format_version 4 (v1 to v3 still read); CSV adds a `multiplier` column; stores the multiplier per stage, never the basis.
- Files read: rates `aidlc/stage-credits-rates.json` (or `--rates-file`), adjustments `aidlc/stage-credits-adjustments.json` (or `--adjust-file`).

### Frameworks & Libraries
- None third-party. Node built-ins: fs, os, path, child_process (`execFileSync git log`, fixed args, no shell, in project.mjs `readGitHistory`/`commitsInWindow`), url, test, assert.

### Test Coverage
- **Test Directories**: aidlc-stage-credits/test/ (about 113 `test(` cases: actions 26, hours 19, artifacts 13, exportfile 12, project 9, adjust 7, cli 7, credits 7, intents 7, complexity 3, figures 3) plus fixtures/real-sample/
- **Test Frameworks**: node:test, node:assert/strict
- **Coverage Config**: absent

### Code Quality Indicators
- **Linting**: none found
- **CI/CD**: .github/workflows/test.yml (npm test, Node 22), release.yml (not opened)
- **Documentation**: README.md (adjust section, usage), SKILL.md (run steps and a "Writing the adjustments file" procedure), JSDoc on most exports

### Technical Debt Signals
- Three separate option loops in `cli.main` (report, export, combine) plus a fourth for `artifacts`; every new option needs adding in each branch and in `USAGE`. `combine` does not accept `--adjust-file` (it reads multipliers from the export).
- `--no-llm-adjust` name is historical: the tool never calls an LLM.
- Silent `catch {}` in readers (sessions, write files).
- `artifacts` git and session reads use wall-clock windows from audit shards; deleted or renamed files are not handled (`--no-renames`).

## Handoff Summary
- **Intent-relevant finding**: Adjusting factors are NOT computed by the tool. `src/adjust.mjs` only parses a JSON file (`{format_version:1, intents:{<intent>:{<stage>:{multiplier, basis?}}}}`), clamps each multiplier to 0.25 to 4.0 (`clampMultiplier`) and applies it (`applyAdjustments`: `adjManual = manual x multiplier`, `adjSaved = adjManual - actual`; missing entry means 1; unmatched entries give stderr warnings). `actions.mjs` `adjustHours()` (used by `runReport` and `collectRun` for export) loads the file through `project.mjs` `loadAdjustments` (explicit `--adjust-file`, else `aidlc/stage-credits-adjustments.json`, missing project file means null; `--no-llm-adjust` skips it). The multipliers are judged separately by Kiro (an LLM) following the SKILL.md section "Writing the adjustments file (only when the person asks)": run `aidlc-stage-credits artifacts` (new in the working tree, `runArtifacts` plus changes.mjs), read each stage's files, commits and changed files, pick one multiplier per stage anchored to the rate-table hours, write the JSON file by hand, rerun the report. `export` stores each stage's multiplier (v4); `combine` applies `st.multiplier ?? 1` times rates-based manual hours, or 1 with `--no-llm-adjust`. The rate-table level comes from `complexity.mjs` (`complexityPoints`, `levelFor`) and `rates.mjs` `resolveHours`, which is automatic and unrelated to the adjustments file.
- **Risks / follow-up**: A new built-in `adjust` option must be added to the `report` and `export` option loops (and `USAGE`, README, SKILL.md; tests match `USAGE`). Judging a multiplier from content needs reading artifacts and git diffs and a judgment; the tool is synchronous, dependency-free and has no LLM client, so a built-in computation must be a deterministic heuristic (for example from `artifacts` data: changed lines, file counts, commits) or must write/merge into the existing adjustments file under the existing rule of never overwriting an existing entry without asking. Existing tests pin output lines, `USAGE` and export v4 shape. Uncommitted working-tree changes (changes.mjs, STAGE_SKIPPED windows in lib.mjs, `runArtifacts`, `loadAdjustments` unchanged from earlier) are part of the code as it is now.

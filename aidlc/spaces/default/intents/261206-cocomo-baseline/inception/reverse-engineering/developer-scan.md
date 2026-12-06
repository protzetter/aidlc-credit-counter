## Developer Code Scan Results

Intent: 261206-cocomo-baseline. Breadth: focused scan of `aidlc-stage-credits/`. Depth: Minimal. Head commit e8bac0103b823e937fa21878d5bd90177a170ba0 (1.6.0). Working tree has uncommitted edits to `src/assistant.mjs`, `test/assistant.test.mjs` and `test/fake-assistant.mjs`.

### Scan Coverage
- **Analyzed deeply**:
  - aidlc-stage-credits/src/ (all 12 modules read in full: actions, adjust, assistant, changes, cli, complexity, exportfile, intents, lib, project, rates; `actions.mjs` including `runAdjust`)
  - aidlc-stage-credits/bin/aidlc-stage-credits.mjs
  - aidlc-stage-credits/package.json
  - aidlc-stage-credits/test/*.test.mjs and test/fake-assistant.mjs (every case title read; bodies read for hours, actions, artifacts and the fake assistant; the rest at title level)
  - aidlc-stage-credits/SKILL.md and README.md (rates, adjust and artifacts sections read; the rest skimmed)
- **Skimmed only**:
  - aidlc-stage-credits/test/fixtures/real-sample/ (only `expected.json` opened)
  - .github/workflows/ (`test.yml` read, `release.yml` first 40 lines)
- **Left out**: AI-DLC's own install and workspace (`.kiro/`, `aidlc/` except the intent record this stage writes, the AI-DLC marked block of `.gitignore` and `AGENTS.md`). No build output or dependency folders exist in the package. No project tests or programs were run.

### Packages Found
- aidlc-stage-credits — npm package (private, version 1.6.0, `bin` entry) — JavaScript ESM (`.mjs`) — CLI that reports Kiro credits and manual, actual, saved and adjusted hours per AI-DLC stage; actions report, export, combine, artifacts, adjust.

### Build System
- **Type**: none (plain Node ESM, no build step); `npm test` runs `node --test test/*.test.mjs`.
- **Config Files**: aidlc-stage-credits/package.json (`engines.node >= 22`, `files`: bin, src, SKILL.md, README.md); .github/workflows/test.yml, release.yml (tag check against package version, `npm pack`, release environment).
- **Build Dependencies**: none; imports flow bin -> cli -> actions -> (project, exportfile, intents, rates, complexity, adjust, assistant, changes) -> lib; rates -> complexity; project -> rates, adjust, changes, lib; intents -> lib, rates, adjust; assistant -> adjust. No cycles.

### APIs Discovered
- CLI — bin/aidlc-stage-credits.mjs via `cli.main` — 5 actions (report default, export, combine, artifacts, adjust) and `--help`; options `--intent`, `--rates-file`, `--adjust-file`, `--no-llm-adjust`, `--person`, `--force`, `--all`, `--assistant`, `--timeout`, `--yes`. Each action has its own option loop in `cli.mjs`; `pathOption` and `valueOption` are the shared readers; `USAGE` is pinned by tests.
- Files — rates file (`aidlc/stage-credits-rates.json` or `--rates-file`), adjustments file (format_version 1), export file (JSON or CSV, format v4, 12 CSV columns).
- Skill — SKILL.md for Kiro.

### Frameworks & Libraries
- None third-party. Node built-ins: node:fs, node:os, node:path, node:child_process (`git log` via `execFileSync`; assistant via `spawnSync`, no shell), node:url, node:test, node:assert/strict.

### Test Coverage
- **Test Directories**: aidlc-stage-credits/test/ (12 test files, 138 `test(` cases: actions 38, hours 19, adjust 13, artifacts 13, exportfile 12, project 9, cli 8, credits 7, intents 7, assistant 6, complexity 3, figures 3) plus `fake-assistant.mjs` helper and `fixtures/real-sample/`.
- **Test Frameworks**: node:test with node:assert/strict.
- **Coverage Config**: absent. Tests build temp project folders (`put`, `tmp`/`fixture` helpers) and, for git, run `git init` in them.

### Code Quality Indicators
- **Linting**: none found.
- **CI/CD**: .github/workflows/test.yml (push and pull request, Node 22, `npm test`), release.yml (tag `v*`).
- **Documentation**: README.md (141 lines) and SKILL.md; JSDoc on most exports; FR/BR/NFR tags in comments and test names.

### Intent-Relevant Findings (manual hours today and where size data lives)
- **Rate-table hours**: `rates.mjs` `resolveHours(rates, scope, stage, level)` gives `{hours, noRate}`; `loadRates({projectDir, ratesFile})` returns `{rates, source, limits, assistant?}` or `{error}`; `parseRates(text, label)` validates one top-level key per scope plus the reserved keys `complexity` (limits) and `assistant`; any other top-level key is a scope. A malformed file returns `{error: "Rates file <label>: <scope/field> ..."}`; actions turn it into `fail(...)` (exit 1). `--rates-file` replaces the project file and the built-ins; the project file replaces the built-ins (replace, never merge). A file holding only `assistant` keeps the built-in rates (`withAssistant`). Unknown scope fields are refused (`parseTable` allowed lists).
- **`manual h`**: `intents.mjs` `computeHours(audits, scopes, rates, complexity)` makes one row per intent and stage `{intent, scope, level, stage, manual, actual, saved, noRate}` (actual = sum of the stage's audit windows in hours; saved = manual - actual) and `total {manual, actual, saved, noRateCount, noComplexityCount}`.
- **`adj manual h`**: `adjust.mjs` `applyAdjustments(hours, adjustments, knownIntents)` adds `multiplier, clamped, adjManual = manual x multiplier (0.25 to 4, default 1), adjSaved`; totals add `adjManual, adjSaved, clampedCount`; warnings for entries matching nothing. The multipliers come from the adjustments file (hand-written or produced by `adjust` through an assistant command).
- **Printing**: `report` = `runReport` -> `hoursHeadline(total)` + `Intents:... Sessions:... Credit records:...` + `formatIntentsReport(totals, hours)`. The table (`formatWithHours`) has the header `['credits','manual h','actual h','saved h','adj manual h','adj saved h']`, a `no rate` suffix on the manual figure, a `*` after a clamped adjusted figure and a footnote, subtotal per intent, `outside any stage` row and `TOTAL`. `export` = `collectRun` (active intent only) -> `reportText` (headline, intent line, `formatReport` credits table, one hours line: manual, actual, saved, adjusted manual, adjusted saved) then writes the file. `combine` = `combineHours(byIntent, rates, noAdjust)` builds its own table `intent, person, scope, complexity, manual h, actual h, saved h, adj manual h, adj saved h` plus `TEAM TOTAL` and calls `hoursHeadline`; v1 exports have blank hours and are left out. Column widths come from the cell texts, so a new column fits by extending `head`, `cells` and the total row in each of the three printers.
- **Export (v4)** carries only `format_version, tool_version, person, intent, scope, complexity, exported_at, stages[{stage, credits, elapsed_hours, multiplier}], outside`; manual hours are NOT stored (recomputed by `combine` from current rates, scope, level). `exportProblem` refuses a version above `FORMAT_VERSION`, so a new per-stage field needs v5 (JSON key, CSV column appended, `parseExport` default for older versions, `CSV_COLUMNS_V4` kept readable, tests `FR6.4` and `NFR3` that pin version 5 as refused).
- **Where lines added and modified per stage exist**: `changes.mjs` `parseFileWrites(jsonlText)` reads Kiro `messages.jsonl` and `sub-executions/*.jsonl` write tool calls (`fs_write`, `str_replace`, `fs_append`) into `{timestamp, path, added, removed}` (`writeSize`: `fs_write` adds every line of `text`, removes 0; `fs_append` adds the lines of `text`; `str_replace` adds the lines of `newStr` and removes the lines of `oldStr`; failed results are dropped, interrupted ones kept). `changedFilesInWindows(writes, windows, projectRoot)` sums those per project-relative path over the stage windows `start <= t < end`: `[{path, writes, added, removed}]` sorted by path. Only `project.mjs` `readFileWrites(sessions)` (needs `findSessions(sessionsRoot, root)`) supplies writes; today only `collectStageEvidence` (private in `actions.mjs`, used by `runArtifacts` and `runAdjust`) calls it, per stage with `windows` from `parseStageWindows`. `report`, `export` and `combine` do NOT read session file writes today. `export` and `report` already have `sessionsRoot`; `combine` has none and works from export files alone.
- **What counts as source versus tests or docs**: `changes.mjs` does no classification. `projectRelative` only drops paths outside the project and under the top folders `SKIPPED_TOP_FOLDERS = ['aidlc', '.kiro', '.git']`; every other written file (source, tests, README, JSON, fixtures) counts equally in `added` and `removed`. Any source/test/docs filter or language-specific counting (SLOC versus raw lines, blank and comment lines) would be new logic. "Lines modified" is not a separate figure: there is `added` and `removed` only (a replacement counts as +newStr lines and -oldStr lines).
- **Intent record and sessions**: `parseStageWindows` windows are per intent from audit shards; credits and writes both use Kiro session timestamps; a stage with no write calls (shell or non-Kiro changes) has no size data; `artifacts` marks such a stage "no readable artifact" only when it also has no record files and no commits.
- **CLI plumbing**: each action branch in `cli.main` loops over its own options and passes `{ratesFile, adjustFile, noAdjust}` down; a new rates-file field needs no new CLI option but `--rates-file` already reaches report, export, combine and adjust.
- **Style to follow for a new pure module**: `rates.mjs` and `complexity.mjs`: header comment (pure, hours only, NFR5), named exports with JSDoc, constants exported (`DEFAULT_LIMITS`, `BUILT_IN_RATES`), errors returned as `{error: "Rates file <label>: ..."}` strings naming file and field, never thrown; `isHours`/`isObject` helpers; tests in `test/<module>.test.mjs` use `node:test`, temp folders and FR/BR tags in titles.

### Technical Debt Signals
- Three option loops in `cli.main` repeat the rates/adjust/no-adjust handling; `USAGE` is pinned by tests.
- Private data assembly: `collectStageEvidence` is not exported; `report` and `export` have no code-size path (no `sessionsRoot` use for writes).
- `rates.mjs` treats every unknown top-level key as a scope, so a new top-level `cocomo` block must be added next to the `complexity` and `assistant` special cases in `parseRates`, in `withAssistant`'s "only reserved keys" test (`Object.keys(parsed.rates).length === 0 && parsed.limits === undefined` would misread a file holding only `cocomo`) and in `loadRates` return shape.
- Wall-clock `actual h` includes idle time; changed-file data covers only Kiro's three write tools (shell edits and renames absent); `fs_write` removes 0 because the replaced content is unknown.
- Bare `catch {}` blocks in `project.mjs` skip unreadable files silently; Kiro session format and AI-DLC audit format are undocumented dependencies.
- CI has no lint step; no coverage config; working-tree edits to `assistant.mjs` and two tests are uncommitted.

## Handoff Summary
- **Intent-relevant finding**: manual hours are `resolveHours` (rates.mjs) summed per stage by `computeHours` (intents.mjs:67) and multiplied by per-stage adjustment multipliers in `applyAdjustments` (adjust.mjs:88); printed by three separate formatters: `formatWithHours` (intents.mjs, report), `reportText` (actions.mjs, export, one totals line) and `combineHours` (actions.mjs, combine). Per-stage `added`/`removed` line counts exist only in `changedFilesInWindows` (changes.mjs) over `readFileWrites` and are computed today only inside the private `collectStageEvidence` for `artifacts` and `adjust`; source, tests and docs are not distinguished (only `aidlc/`, `.kiro/`, `.git/` are excluded).
- **Risks / follow-up**: (1) `combine` reads export files only, so a COCOMO figure must travel in the export (a hours-only per-stage value, format v5; v4 and older must still read with the figure blank, and `exportProblem` and tests refusing version 5 change). (2) `parseRates` and `withAssistant` need the `cocomo` reserved key and an "only reserved keys" fix. (3) Size eligibility has no source/test/docs rule today; the stage's `added` and `removed` need a stated definition (for example added plus modified lines, with tests and docs counted or filtered) and unit conversion to KSLOC. (4) `fs_write` counts a whole-file write as all added lines even when it replaces a file, so repeated rewrites inflate size. (5) Report and export must read session writes (`readFileWrites` and `findSessions`) which they skip today; a missing session folder must give blank, not 0. (6) Keep NFR5 (hours only, no paths) and zero dependencies; `artifacts.test.mjs` asserts no dependencies and no network calls in `src` and `bin`.

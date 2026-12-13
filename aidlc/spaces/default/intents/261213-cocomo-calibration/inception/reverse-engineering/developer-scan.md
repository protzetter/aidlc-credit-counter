## Developer Code Scan Results

Focused scan for intent `261213-cocomo-calibration` ("i want to be able to calibrate cocomo estimations"). Package `aidlc-stage-credits` 1.10.0, head `49b89316e7ff906eed3c499af636f70c787c922d`. Nothing was run.

### Scan Coverage
- **Analyzed deeply**:
  - aidlc-stage-credits/src/cocomo.mjs (whole)
  - aidlc-stage-credits/src/rates.mjs (whole)
  - aidlc-stage-credits/src/changes.mjs (whole)
  - aidlc-stage-credits/src/intents.mjs (whole)
  - aidlc-stage-credits/src/actions.mjs (whole, lines 1 to 800 read to the last line)
  - aidlc-stage-credits/src/project.mjs (whole)
  - aidlc-stage-credits/src/explain.mjs (whole)
  - aidlc-stage-credits/README.md (COCOMO II baseline section), aidlc-stage-credits/SKILL.md (cocomo lines found by search)
  - aidlc-stage-credits/test/cocomo.test.mjs (searched and read the lines-counting part), plus searched hits in actions, hours, explain, exportfile, html, charts and artifacts tests
- **Skimmed only**: aidlc-stage-credits/src/exportfile.mjs (lines 1 to 200: format, build, CSV write), aidlc-stage-credits/src/cli.mjs (lines 1 to 200: usage, option readers, report/export/combine loops), aidlc-stage-credits/src/lib.mjs (`parseStageWindows` read), aidlc-stage-credits/src/adjust.mjs (header and symbol list), aidlc-stage-credits/src/assistant.mjs (symbol list), aidlc-stage-credits/src/cli.mjs after line 200 (artifacts and adjust loops), aidlc-stage-credits/src/complexity.mjs, aidlc-stage-credits/src/html.mjs, aidlc-stage-credits/src/charts.mjs, aidlc-stage-credits/bin/aidlc-stage-credits.mjs, the other test files, aidlc-stage-credits/package.json
- **Left out**: aidlc-stage-credits/test/fixtures/real-sample/ (not opened), `.kiro/`, `.github/`, `aidlc/` (except the existing code knowledge store), AI-DLC marked blocks of `AGENTS.md` and `.gitignore`

### Packages Found
- aidlc-stage-credits — Node ESM command-line tool and Kiro skill — JavaScript — credits per AI-DLC stage, hours estimates, COCOMO II baseline (single package, no workspace manifest)

### Build System
- **Type**: none (plain `.mjs`, no build step)
- **Config Files**: aidlc-stage-credits/package.json (version 1.10.0, `engines.node >=22`, `npm test` = `node --test test/*.test.mjs`)
- **Build Dependencies**: none

### APIs Discovered
- Command line — aidlc-stage-credits/src/cli.mjs `main` — actions `report` (default), `export`, `combine`, `artifacts`, `adjust`. COCOMO shows in `report` (column `cocomo h`, explanation block, `--html` page), `export` (`cocomo_hours` per stage) and `combine` (sum of exported figures). No command or option sets COCOMO settings; the only way is the rates file `cocomo` block; `--rates-file` is the only COCOMO-relevant flag (on `report`, `export`, `combine`).
- Rates file — `aidlc/stage-credits-rates.json` or `--rates-file` — reserved keys `cocomo`, `assistant`, `complexity`; other keys are scopes.
- Export file v5 — JSON or CSV — per stage `cocomo_hours` (number or null); no lines, no settings, no sizes (NFR5).

### Current calibration knobs (the `cocomo` block, `src/cocomo.mjs` `parseCocomo`)
All fields optional; unset fields take `DEFAULT_COCOMO`. The block is validated when the rates file is read, so a bad block stops `report`, `export`, `combine` and `adjust` (they all call `loadRates`) with exit 1 and no figures.
- `a`: number above zero, default 2.94 (`isPositive`: finite, `> 0`). Linear multiplier on effort.
- `hours_per_person_month`: number above zero, default 152. Linear multiplier on hours.
- `scale`: object; keys `PREC FLEX RESL TEAM PMAT`; value is a RATING NAME string (`very_low low nominal high very_high extra_high`), resolved to the published number. Raw numbers are not accepted. Sum of the five sets the exponent: `B = 0.91 + 0.01 x sum`; nominal sum 18.97 gives B 1.0997.
- `multipliers`: object; keys `RELY DATA CPLX RUSE DOCU TIME STOR PVOL ACAP PCAP PCON APEX PLEX LTEX TOOL SITE SCED` (17); rating name values; the product is a linear multiplier (nominal product 1.00). Ratings with no published value (`null` in `EFFORT_MULTIPLIERS`) are refused.
- Not configurable (fixed in code): the exponent base 0.91 and step 0.01; the formula `hours = a x (lines/1000)^B x EM x hoursPerPersonMonth` (`cocomoHours`); the published value tables; the schedule constants (COCOMO II C and D are not used at all, effort only); the once-per-intent allocation (`allocateCocomo`); the size rules (see below); per-scope, per-intent or per-stage overrides.
- Error texts (all `Rates file <label>: ...`, `<label>` = `aidlc/stage-credits-rates.json` or the `--rates-file` argument as typed): `cocomo must be an object.`; `cocomo has unknown field "<k>".`; `cocomo.a must be a number above zero.` and the same for `cocomo.hours_per_person_month`; `cocomo.scale must be an object.` / `cocomo.multipliers must be an object.`; `cocomo.scale.<name> is not a known name.`; `cocomo.scale.<name> has unknown rating "<x>"; use very_low, low, nominal, high, very_high, extra_high.`; `cocomo.multipliers.<name> has no value for rating "<r>".`
- Layering (`loadRates`, `withAssistant`): `--rates-file` replaces the project file and the built-ins; the project file replaces the built-ins; blocks are never merged. `cocomo` in the loaded result is always present: the file's block (already defaulted field by field) or `DEFAULT_COCOMO`. A file holding only `cocomo`, `assistant` or `complexity` (no scopes, no `complexity` limits) keeps the built-in hours rates (`builtInHours: true`). A `--rates-file` without a `cocomo` block therefore resets COCOMO to the defaults even if the project file has one.
- Visibility: `explain.mjs` `cocomoItems` prints in the report explanation `COCOMO: A <a>, exponent B <b> (scale-factor sum <s>), effort multipliers product <p>, <h> hours per person-month.` and `All scale factors and effort multipliers are nominal.` or `Not nominal: <NAME rating>, .... All others are nominal.` (only for `report`; `combine` says the COCOMO settings are not in an export).

### Line-count rules (exact)
Source of lines: Kiro session records only; git is not used for COCOMO.
- Reading sessions: `readFileWrites(sessions)` (project.mjs) reads each matching session's `messages.jsonl` and every `sub-executions/*.jsonl`; sessions are matched by `workspacePaths` or `rootPaths` containing the project root (`findSessions`). All writes from all sessions are pooled and sorted by time, never tied to an intent except through the audit windows.
- Which calls count (`parseFileWrites`, changes.mjs): `tool_call` with `toolName` in `WRITE_TOOLS` = `fs_write`, `str_replace`, `fs_append`; needs `args.path` (trimmed, non-empty) and a valid timestamp; first call per `toolCallId` within a file wins. A call whose `tool_result` has `success: false` is dropped unless the content matches `/interrupted/i` (an interrupted call counts). Shell-made changes, other tools and file creation outside these tools are never counted.
- Lines per call (`writeSize`): `fs_write` adds every line of `args.text` and removes 0 (a whole-file write; what it replaced is unknown); `fs_append` adds the lines of `text`; `str_replace` adds the lines of `newStr` and removes the lines of `oldStr`. `lineCount`: empty or non-string is 0; otherwise one trailing newline is dropped and the rest split on `\n`, so blank lines, comments and generated text all count.
- Which writes: `projectRelative` keeps a path inside the project root (relative paths resolve against the root; absolute paths outside it, or starting `..`, are dropped) and drops any path whose FIRST segment is `aidlc`, `.kiro` or `.git` (`SKIPPED_TOP_FOLDERS`, a constant, not configurable). Everything else counts, including tests, documentation (`README.md`, docs), configuration, lockfiles, `.github/` and `node_modules`.
- Summing: `changedFilesInWindows` keeps a write when `start <= timestamp < end` for ANY window of the stage, grouped per file with `writes`, `added`, `removed`. `stageCodeLines` returns the SUM OF `added` only (removed lines are ignored; no netting; a file rewritten five times counts five times). `stageSizes` builds `Map<intent, Map<stage, lines>>` from `parseStageWindows(text)` without `now` (an open window ends at that audit's last timestamp).
- Overlap effects: two stages of one intent with overlapping windows both count a write in the overlap, so the intent total double counts it; two intents each count a write that falls in a window of each. A stage with 0 lines has `null` share and shows `n/a`.
- Intent figure (`computeHours` with `allocateCocomo`): `figure = cocomoHours(sum of lines of stages with lines)`; each stage share = figure x lines / total. `cocomoHours` returns `null` for lines `<= 0`. Report TOTAL is the sum of intent figures; the headline and `saved h` never use it. `report` explanation per intent shows `lines` (`reportExplainRow`: sum of stage lines, or none) and the intent COCOMO figure.
- Evidence of inflation to check: the `artifacts` action prints `changed files: N (+added -removed lines)` and per file writes and `+/-` counts, from the same `changedFilesInWindows`; `fs_write` shows `-0` always, so rewrites are visible as many writes with only additions.

### Data available to calibrate against reality (today, none is combined with COCOMO)
- `actual h` per stage and intent: elapsed wall-clock of the audit windows (`stageElapsedHours`), includes idle time; open window ends at the audit's last timestamp. Available per row in `computeHours` (`rows[].actual`) and in the export (`elapsed_hours`).
- `manual h`: rate-table hours by scope, stage and complexity level (`resolveHours`), an assumption, not a measurement. Not stored in an export.
- `credits` per stage from Kiro `usage_summary` records (`attributeIntents`); a cost measure, not hours.
- Lines per intent and stage (`stageSizes`): in memory and printed in the report explanation per intent (`lines`), and the `artifacts` per-file counts. Not in any export, not in JSON.
- Git: `readGitHistory(projectDir)` runs `git log --format=@@commit <hash> <ct> --name-only --relative --no-renames` (files per commit, commit times, no line counts); `commitsBetween` maps commits to stage windows; `locateChanges` finds the first later commit per file. Used by `artifacts` and `adjust` only. `commitsInWindow` exists in project.mjs but is not imported by actions.mjs. There is no `--numstat` or `git diff` call anywhere, so net committed lines are not available without new git calls; git is optional (a missing or failing git is a `Warning:` on stderr).
- Existing calibration-like pattern: `adjust` (assistant program) writes `aidlc/stage-credits-adjustments.json` (format_version 1, per intent and stage `multiplier`, clamped 0.25 to 4.0; `basis` kept only by `adjust`), with preview and `--yes`, atomic write (`writeAdjustments`: temp file then rename), merge of existing entries (`mergeAdjustments`), and `report` shows `adj manual h`. COCOMO has no equivalent file or multiplier. `export` carries per-stage `multiplier` and `cocomo_hours`; `combine` takes cocomo from exports and never recomputes.

### Frameworks & Libraries
- None (Node built-ins only: node:fs, node:path, node:os, node:child_process, node:test, node:assert/strict).

### Test Coverage
- **Test Directories**: aidlc-stage-credits/test/ (16 test files plus fake-assistant.mjs; counts not run)
- **Test Frameworks**: `node:test`
- **Coverage Config**: absent
- Pins for this area: `cocomo.test.mjs` (nominal scale sum 18.97 and multiplier 1.00, DEFAULT a 2.94 and 152, published values of PREC and CPLX, 10 KLOC about 36.99 person-months and 5,622 h, overrides `a`, `hours_per_person_month`, `CPLX high`, empty block equals DEFAULT_COCOMO, errors for unknown `foo`, `scale.XXXX`, `multipliers.XXXX`, `scale.PREC huge`; `stageCodeLines` = 30+5+10+4 with aidlc, .kiro, .git and out-of-window writes excluded and `removed` ignored; no writes means 0 and `cocomoHours` null; per-intent per-stage sizes), `hours.test.mjs` (header row regex with `cocomo h`, no `cocomo h:` line shape, cocomo once per intent split by lines with intents apart, export holds the shares), `actions.test.mjs` (block in the project file used, `{cocomo:{a:5.88}}` keeps built-in hours; `RELY extra_high` stops `report` and `export`; `--rates-file` replaces the project block; export `cocomo_hours` null without writes; CSV header with `cocomo_hours`), `explain.test.mjs` (`COCOMO: A 2.94, exponent B 1.0997 ... product 1.00, 152`, non-nominal listing), `artifacts.test.mjs` (`fs_write`, `str_replace`, `fs_append` sizes, interrupted call counts, failed call does not, `changed files: 3 (+4 -1 lines)`), `exportfile.test.mjs` (`cocomo_hours` v5), `html.test.mjs` and `charts.test.mjs` (no bar for a missing cocomo figure). No test covers `projectRelative` edge cases (path outside root) or overlapping windows.

### Code Quality Indicators
- **Linting**: none found
- **CI/CD**: not read this run (prior store: `.github/workflows/test.yml`, `release.yml`)
- **Documentation**: README.md "COCOMO II baseline" documents formula, size rule ("lines added in the project files Kiro wrote ... tests and documentation count. The tool does not run git for it"), the block, error example, layering and tables; it states "COCOMO II was calibrated on projects of about 2 KLOC and up" and "No calibration against this team's hours has been done." SKILL.md says never create or change a rates file or `cocomo` block unless asked.

### Technical Debt Signals
- Size counts added lines of every write call (rewrites and appends add again; `removed` is tracked but ignored by `stageCodeLines`), so it is gross written lines, not net change; documented as "lines added" but the inflation is not mentioned in README (cocomo.mjs, changes.mjs `stageCodeLines`).
- Rating-name-only settings: a calibration needs raw numeric `A`, exponent base or a result scale factor; none exist. Only `a` and `hours_per_person_month` are free numbers.
- Calibration inputs are not exposed as data: no lines or `manual h` in exports; `combine` cannot recompute COCOMO or calibrate (settings and lines not in an export).
- `actual h` is wall clock, so any fit against it carries idle-time noise.
- Same-looking duplicates: multiplier range 0.25 to 4.0 in adjust.mjs and exportfile.mjs; COCOMO tables duplicated in README.md.
- `reportExplainRow` and `explain.mjs` are the one place that already shows lines per intent next to the COCOMO figure.

## Handoff Summary
- **Intent-relevant finding**: Today COCOMO can be tuned only through the rates-file `cocomo` block (cocomo.mjs `parseCocomo`; rates.mjs `parseRates` -> `withAssistant`): `a`, `hours_per_person_month`, and rating names for 5 scale factors and 17 multipliers. The size is gross added lines of `fs_write`/`str_replace`/`fs_append` calls in the stage windows, excluding top folders `aidlc`, `.kiro`, `.git` only (changes.mjs `writeSize`, `projectRelative`, `stageCodeLines`; `fs_write` removes 0, `removed` ignored). The model has no calibration step or file; the `adjust` command (actions.mjs `runAdjust`, adjust.mjs, project.mjs `writeAdjustments`) is the existing pattern of a tool-written JSON file with a preview, `--yes`, atomic write and merge. Inputs to fit against exist per intent and stage: `actual h` (wall clock), `manual h`, `credits`, lines (`stageSizes`); git history is read only for file names and commit times, never for line counts.
- **Risks / follow-up**: (1) Keep `report`, `export`, `combine` and `adjust` failing on a bad `cocomo` block with the current message shapes (`Rates file <label>: cocomo...`), pinned in cocomo.test.mjs and actions.test.mjs. (2) The layer rule (`--rates-file` replaces the project file, no merging) means a calibration file path must say whether it layers. (3) Exports v5 hold `cocomo_hours` only; a change of the formula or the line rule changes figures without a format change, and `combine` shows exported figures as their authors computed them. (4) Layout tests pin `cocomo h` header and forbid a `cocomo h:` line shape; explanation text is pinned in explain.test.mjs. (5) The tool is dependency-free, offline and read-only apart from the files the person names; `adjust` is the only program-starting action besides git. (6) `actual h` is idle-inclusive wall clock, so a fitted factor is noisy and low-count (few intents).

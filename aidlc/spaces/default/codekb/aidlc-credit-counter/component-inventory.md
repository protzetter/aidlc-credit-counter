# Component Inventory
## lib.mjs
- Type: library module. Path: aidlc-stage-credits/src/lib.mjs.
- Responsibility: parse stage windows (start, complete and skip events; a window still open ends at `now` or the last timestamp) and credit records, select sessions, attribute credits for ONE intent (`attribute`), format the single-intent table (`formatReport`). Pure.
- Depends on: nothing.
## intents.mjs
- Type: library module. Path: aidlc-stage-credits/src/intents.mjs.
- Responsibility: `attributeIntents`, `stageElapsedHours` (actual h: sum of window lengths per stage), `stageSizes` (lines added per stage via `stageCodeLines`), `computeHours` (manual, actual, saved per intent and stage via `resolveHours`, plus the `cocomo` share via `allocateCocomo`, once per intent), `hoursHeadline` (adds no-rate, no-complexity and adjusted notes; no cocomo text), `reportModel` (head, body, footnote, data), `formatIntentsReport` (`formatWithHours`), `reportHtml` (summary table, bar charts, per-intent details with timeline, explanation section). Pure.
- Depends on: lib.mjs, rates.mjs, adjust.mjs, cocomo.mjs, changes.mjs, html.mjs, charts.mjs.
## rates.mjs
- Type: configuration module. Path: aidlc-stage-credits/src/rates.mjs.
- Responsibility: built-in manual-hours table (`TABLE`, `SCOPE_DEFAULTS`, small = 0.5 x and large = 2 x medium), `parseRates` validation (reserved keys `complexity`, `assistant`, `cocomo`; the `cocomo` entry goes to `parseCocomo`), `loadRates` (`--rates-file` over project file over built-ins; returns limits, cocomo settings (file block or `DEFAULT_COCOMO`), `kind`, `builtInHours` and assistant, via `withAssistant`), `resolveHours` fallback chain with level. Reads a file only in `loadRates`.
- Depends on: complexity.mjs, cocomo.mjs, node:fs, node:path.
## cocomo.mjs
- Type: library module. Path: aidlc-stage-credits/src/cocomo.mjs.
- Responsibility: COCOMO II.2000 Post-Architecture tables (`SCALE_FACTORS` 5, `EFFORT_MULTIPLIERS` 17, six ratings), `DEFAULT_COCOMO` (A 2.94, nominal, 152 h per person-month), `parseCocomo` (fields `a`, `hours_per_person_month`, `scale`, `multipliers`; rating names only), `cocomoHours(lines, settings)` (`a x KLOC^B x product(EM) x hours per PM`, `B = 0.91 + 0.01 x sum(scale)`, null for lines <= 0), `allocateCocomo` (one figure per intent, split by line share). Pure.
- Depends on: nothing.
## complexity.mjs
- Type: library module. Path: aidlc-stage-credits/src/complexity.mjs.
- Responsibility: `complexityPoints(windows, idCount)`, `levelFor(points, limits)`, `BOOTSTRAP_STAGES`, `DEFAULT_LIMITS`. Pure.
- Depends on: nothing.
## adjust.mjs
- Type: library module. Path: aidlc-stage-credits/src/adjust.mjs.
- Responsibility: `parseAdjustments`, `clampMultiplier` (0.25 to 4.0), `applyAdjustments` (adds multiplier, clamped, adjManual, adjSaved; unmatched-entry warnings), `extractReply`, `mergeAdjustments`, `serializeAdjustments`. It computes no multiplier itself. Pure.
- Depends on: nothing.
## assistant.mjs
- Type: adapter module. Path: aidlc-stage-credits/src/assistant.mjs.
- Responsibility: `splitCommand`, `buildPrompt` (evidence, never file contents), `runAssistant` (`spawnSync`, no shell, timeout). The only program started besides git.
- Depends on: adjust.mjs, node:child_process.
## changes.mjs
- Type: library module. Path: aidlc-stage-credits/src/changes.mjs.
- Responsibility: `writeSize` (lines per write call: `fs_write` adds all lines and removes 0, `fs_append` adds, `str_replace` adds newStr lines and removes oldStr lines), `parseFileWrites` (failed calls dropped unless interrupted), `projectRelative` (skips top folders `aidlc`, `.kiro`, `.git`, and paths outside the project), `changedFilesInWindows`, `stageCodeLines` (sum of added lines, the COCOMO size), `parseGitLog`, `commitsBetween`, `locateChanges`. Pure.
- Depends on: node:path.
## explain.mjs
- Type: library module. Path: aidlc-stage-credits/src/explain.mjs.
- Responsibility: the block "How the hours are worked out" for `report` and `combine`: `explainModel`, `explainText` (wrapped at 100 columns), `explainHtml` (lists and an inputs table, escaped, no script); fixed definitions of manual h, complexity, actual h, adj manual h and cocomo h; settings in effect (hours table source, complexity limits, `COCOMO: A ..., exponent B ..., effort multipliers product ..., ... hours per person-month`, the non-nominal ratings, adjustments state); inputs per intent (points, level, lines, cocomo, stages without a rate). Pure.
- Depends on: adjust.mjs, cocomo.mjs, complexity.mjs, html.mjs.
## project.mjs
- Type: data-access module. Path: aidlc-stage-credits/src/project.mjs.
- Responsibility: find the project root, active space and intent; list intents and read scopes; count requirement IDs; read audit text; find Kiro sessions and credit records; `loadAdjustments`, `writeAdjustments` (temp file then rename); `stageArtifactFiles`; `readFileWrites` (messages.jsonl and sub-executions/*.jsonl of every matching session, sorted by time); `readGitHistory` (runs `git log` with `--name-only`, no line counts); `commitsInWindow` (exported, not used by actions.mjs).
- Depends on: lib.mjs, rates.mjs, adjust.mjs, changes.mjs, node:fs, node:path, node:child_process.
## exportfile.mjs
- Type: library module. Path: aidlc-stage-credits/src/exportfile.mjs.
- Responsibility: build, serialize (JSON/CSV), parse and validate the export file (format version 5, 13 CSV columns incl. multiplier and cocomo_hours; v1 to v4 read; higher refused). No lines, no settings in the file. Pure.
- Depends on: lib.mjs (`OUTSIDE`).
## html.mjs
- Type: library module. Path: aidlc-stage-credits/src/html.mjs.
- Responsibility: `escapeHtml`, `renderTable` (caption, scoped header cells, numeric columns), `renderPage` (HTML5 shell with `headline` and `notes` paragraphs, `sections`, inline CSS and optional script). Pure.
- Depends on: nothing.
## charts.mjs
- Type: library module. Path: aidlc-stage-credits/src/charts.mjs.
- Responsibility: Okabe-Ito `PALETTE` and `SERIES_COLOURS` (actual, manual, adjManual, cocomo, saved, adjSaved, credits, elapsed), `niceTicks`, `barChart` (SVG, legend buttons, `missingNote`), `timelineChart`, `CHART_CSS`, `CHART_SCRIPT`. Skimmed. Pure.
- Depends on: nothing found.
## actions.mjs
- Type: service module. Path: aidlc-stage-credits/src/actions.mjs.
- Responsibility: `runReport`, `runExport` (active intent, via `collectRun`), `runCombine` (with `combineHours`, `combineHoursText`, `combineHtml`; cocomo only from exports), `runArtifacts`, `runAdjust` (preview, `--yes`, assistant, write); private `adjustHours`, `collectStageEvidence`, `levelOfIntent`, `reportExplainRow` (lines and COCOMO per intent for the explanation), `reportText`, `pickIntents`, `writeHtmlFile` (temp file, then rename or hard link). Never prints or exits.
- Depends on: lib, intents, rates, complexity, adjust, assistant, changes, project, exportfile, explain, html, charts, node:fs, node:os, node:path.
## cli.mjs
- Type: command-line layer. Path: aidlc-stage-credits/src/cli.mjs.
- Responsibility: read the action and options (`--intent`, `--person`, `--force`, `--rates-file`, `--adjust-file`, `--no-llm-adjust`, `--html`, `--all`, `--assistant`, `--timeout`, `--yes`), call the actions, return what to print and the exit code; usage text; tool version. No COCOMO option.
- Depends on: actions.mjs, node:fs.
## aidlc-stage-credits.mjs
- Type: entry script (bin). Path: aidlc-stage-credits/bin/aidlc-stage-credits.mjs.
- Responsibility: passes `process.cwd()` and `~/.kiro/sessions` to `main`, prints stdout and stderr, sets the exit code; the only file that prints.
- Depends on: cli.mjs, node:os, node:path.
## actions.test.mjs
- Report, errors, export, combine, adjusted and cocomo columns, a `cocomo` block in the project file and `--rates-file` replacement (bad block stops `report` and `export`), artifacts, adjust. Depends on actions.mjs, exportfile.mjs, cocomo.mjs.
## adjust.test.mjs
- Parse, clamp, apply, reply extraction, merge, serialize, atomic write. Depends on adjust.mjs, project.mjs.
## artifacts.test.mjs
- Adjustments loading, stage files, git windows, file-write parsing (`fs_write`, `str_replace`, `fs_append`, interrupted and failed calls, `changed files` counts), locate changes, no-dependency and no-network check. Depends on actions.mjs, project.mjs, changes.mjs.
## assistant.test.mjs
- Command split, prompt, run with `fake-assistant.mjs`, failures. Depends on assistant.mjs, rates.mjs.
## charts.test.mjs
- Bar and timeline charts, ticks, legend script behaviour (fake DOM), missing-value note. Depends on charts.mjs.
## cli.test.mjs
- Action routing, options in both forms, usage, tool version, bin spawn. Depends on cli.mjs.
## cocomo.test.mjs
- Tables (nominal sum 18.97, multiplier 1.00, published values), `parseCocomo` overrides and errors, `cocomoHours` (10 KLOC about 5,622 h), `allocateCocomo`, `stageCodeLines` (added only; aidlc, .kiro, .git and out-of-window writes excluded), `stageSizes`. Depends on cocomo.mjs, changes.mjs, intents.mjs, rates.mjs.
## complexity.test.mjs
- Points, levels at the limits, requirement-ID count. Depends on complexity.mjs, project.mjs.
## credits.test.mjs
- Windows, credit records, session selection, attribution, report table. Depends on lib.mjs.
## explain.test.mjs
- Explanation model, text and page, the COCOMO settings line (`A 2.94, exponent B 1.0997 ... product 1.00, 152`), non-nominal listing, combine variant, report and combine runs. Depends on explain.mjs, cocomo.mjs, complexity.mjs, rates.mjs.
## exportfile.test.mjs
- JSON and CSV round trip, allowed fields (incl. `cocomo_hours`), rejects, v1 to v5 reading. Depends on exportfile.mjs, adjust.mjs.
## figures.test.mjs
- Anonymized real records against `expected.json`, field scan. Depends on lib.mjs and the fixture.
## hours.test.mjs
- Rates, computeHours (incl. cocomo split once per intent), table layout regexes (header row with `cocomo h`, subtotal, TOTAL; no `cocomo h:` line), adjusted columns, report, export, combine, `--rates-file`. Depends on rates, adjust, project, intents, exportfile, actions, cli.
## html.test.mjs
- Page for report and combine (title, headline escaped, series titles, no cocomo bar when missing, v1 to v5 exports, no timeline in combine). Depends on html.mjs, intents.mjs, actions.mjs.
## intents.test.mjs
- All-intents attribution, overlap, open windows, exact table layout. Depends on intents.mjs.
## project.test.mjs
- Project root, space, intent, audit text, sessions, intents list, missing audit. Depends on project.mjs.
## fake-assistant.mjs
- Test helper (not a test file): stand-in assistant with several modes. Used by assistant, actions and cli tests.
## Outside the deep scan (prior knowledge kept)
- aidlc-stage-credits/test/fixtures/real-sample/ (records.json, windows.json, expected.json) and .github/workflows/test.yml, release.yml.

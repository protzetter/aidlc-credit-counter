# Code Quality Assessment
## Quick ratings
| Aspect | Rating | Evidence |
|---|---|---|
| Naming clarity | good | descriptive modules and functions; BR/FR/NFR tags tie code to requirements |
| Function size | good | small functions; `runCombine`, `combineHours` and `runArtifacts` are the longest (about 60 to 100 lines) |
| Error handling | good | every action returns a message and exit code; rates and adjustments file errors name file, intent and stage; bare `catch {}` skips unreadable sessions, audit shards, lines and write files silently |
| Test presence | good | about 113 `node:test` cases across all modules, plus a figure check on anonymized real records |
| Duplication | fair | two attribution paths and several table formatters repeat the window-matching loop and `line()` helpers; four option loops in `cli.main` repeat the rates/adjust/no-adjust handling |
| Dead code | good | none noticed |
## Tests, lint, CI, docs
- Tests: `node:test`, about 113 cases (actions 26, hours 19, artifacts 13, exportfile 12, project 9, adjust 7, cli 7, credits 7, intents 7, complexity 3, figures 3); no coverage config; temp-folder fixtures; offline and synchronous.
- Lint/format: none found. CI: `test.yml` runs `npm test` on Node 22.
- Docs: README.md and SKILL.md describe hours, rates, complexity, adjustments, `artifacts` and export v4; JSDoc on most exports. The working tree (uncommitted) updates README, SKILL and tests together with the code.
## What the `adjust` option needs to know
1. **Today's flow** (see architecture.md Data Flow): multipliers exist only as entries of the adjustments JSON file. Nothing computes them; Kiro judges them by hand from `artifacts` output (SKILL.md procedure) and writes the file. `report`, `export` and `combine` merely read, clamp (0.25 to 4.0) and apply them.
2. **Seams**: `adjustHours` in actions.mjs is the one place report and export obtain multipliers; `applyAdjustments(hours, adjustments, knownIntents)` takes a `Map<intent, Map<stage,{multiplier}>>`, so a computed map can be passed without changing it. `runArtifacts` already gathers per-stage files, changed lines (`+added -removed`), commits and uncommitted files, but formats them inline and returns text only; there is no function returning that data.
3. **Option plumbing**: `report` and `export` loops in `cli.main` already carry `adjustFile` and `noAdjust` down to the actions; a new switch must be added to those loops (and `combine` only if it should matter there, but combine reads stored multipliers), to `USAGE` (tests match it), README and SKILL.md. `--no-llm-adjust` is a misnomer (no LLM is called) and must keep working with any new option; the interplay of an existing file, `--adjust-file`, `--no-llm-adjust` and the new option needs one defined precedence.
4. **No LLM, sync, no dependencies**: the tool has no LLM client, is fully synchronous and says "no dependencies"; a computation inside the tool must be a deterministic heuristic over data it can read (changed lines, file counts, commits, sizes of the stage's record files) or must delegate to something outside the tool. A heuristic would be new, unvalidated logic with no ground truth in the repo.
5. **Existing-file rule**: SKILL.md says never overwrite an existing stage entry without asking and never create the file unprompted; the tool itself writes nothing but the export file (NFR5). A computing option must choose between in-memory only (nothing written) and writing the file, and keep this rule.
6. **Export and combine**: v4 already stores the multiplier per stage, so a computed multiplier would travel through `export` and `combine` unchanged; `basis` stays out of exports.
7. **Output pinned by tests**: headline text, table columns, `*` clamp marker, warnings on stderr, `USAGE`; tests build temp project folders, so a new option can be tested offline.
## Technical debt and other findings
1. **Dependence on Kiro's undocumented session format** (`usage_summary`, tool-call records, `session.json` paths): a format change gives silent zeros or an empty changed-file list; no format guard.
2. **Audit parsing assumes field order** (Timestamp, Event, Stage on consecutive lines); `parseStageWindows` keys open windows by stage name only.
3. **Attribution limits**: credits between stages land on "outside"; the running stage shows 0 until its turn ends; rejection and loop-back are not handled. `export` credits use `now` for open windows while `report` ends them at the audit's last time; hours use the no-`now` windows.
4. **Elapsed hours are wall clock**: includes idle time, so `actual h` and `saved h` are noisy (may be negative).
5. **Changed-file data is partial**: only writes by Kiro's three write tools count; shell-made changes, renames (`--no-renames`) and files under `aidlc/`, `.kiro/`, `.git` are not listed; "committed later" picks the first commit after the stage start that touches the file, which may hold other work.
6. **Hard-coded values**: built-in hours table in `rates.mjs`, default limits 20 / 45, multiplier range 0.25 to 4.0, the adjustments file name, the `outside a stage` vs `outside any stage` labels.
7. **Path matching**: session paths are compared as strings after trimming trailing `/` (symlinks, case, Windows separators not handled).
8. **Uncommitted work**: `src/changes.mjs` is untracked and ten other files are modified; the package version is 1.5.0 at head b7da7ab.

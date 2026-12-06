# Code Structure
## Layout
```
aidlc-stage-credits/
  package.json              Configuration (ESM, bin entry, engines node>=22, test script, version 1.6.0)
  SKILL.md                  Skill definition: run steps, options, `adjust`, hand route for the adjustments file
  README.md                 Documentation (usage, rates, complexity, content-adjusted hours, adjust)
  bin/aidlc-stage-credits.mjs   Entry: the only file that prints and sets the exit code
  src/cli.mjs               Controller: argument parsing, usage text, tool version
  src/actions.mjs           Service: runReport, runExport, runCombine, runArtifacts, runAdjust, adjustHours, collectRun, collectStageEvidence, combineHours, levelOfIntent
  src/project.mjs           Data access: project root, space, intents, scopes, audit text, requirement-ID count, sessions, credit records, adjustments file (read and write), artifact files, git history, file writes
  src/lib.mjs               Utility: pure parsing (windows incl. STAGE_SKIPPED), one-intent attribution and table
  src/intents.mjs           Utility: pure all-intents attribution, hours computation, headline and table
  src/rates.mjs             Config: built-in manual-hours table (small/large levels), rates file load and validation
  src/complexity.mjs        Utility: complexity points and level (pure)
  src/adjust.mjs            Utility: adjustments-file parse, clamp, apply, assistant reply extract, merge, serialize (pure)
  src/assistant.mjs         Adapter: split the assistant command, build the prompt, run the program (spawnSync, no shell)
  src/changes.mjs           Utility: file writes (with lines added and removed) from session text, git log parse, changed files per window, change location (pure)
  src/exportfile.mjs        Utility: export object (v4), JSON/CSV write and read, validation (pure)
  test/*.test.mjs           Tests: 12 files, 138 cases; test/fake-assistant.mjs stands in for an assistant
  test/fixtures/real-sample/  Anonymized records, windows and expected figures (JSON)
.github/workflows/          test.yml (npm test in aidlc-stage-credits, Node 22), release.yml (tag v*, version check, npm pack)
OUTCOMES.md                 Record of the first version
```
Everything else at the root belongs to AI-DLC and is out of scope. The optional rates and adjustments files live outside the package at `aidlc/stage-credits-rates.json` and `aidlc/stage-credits-adjustments.json` in the user's project. Uncommitted at scan time: `src/assistant.mjs`, `test/assistant.test.mjs`, `test/fake-assistant.mjs`.
## Patterns
- Functional core, thin I/O layer; named exports only; JSDoc on most exports; business-rule tags (BR, FR, NFR) in comments and test names.
- New pure module style (`rates.mjs`, `complexity.mjs`): header comment, exported constants, `isHours`/`isObject` helpers, errors returned as `{error: "<what> <label>: <field> ..."}` and never thrown.
- Times are epoch milliseconds; windows are `{stage,start,end}`, records `{timestamp,credits}`, writes `{timestamp,path,added,removed}`, changed files `{path,writes,added,removed}`; one-intent totals `{stages:[{stage,credits}], outside, total}`; all-intents totals `{rows:[{intent,stage,credits}], outside, total}`; hours rows `{intent,scope,level,stage,manual,actual,saved,noRate}` and, after `applyAdjustments`, also `{multiplier,clamped,adjManual,adjSaved}`; hours totals add `adjManual, adjSaved, clampedCount`.
- Adjustments are `Map<intent, Map<stage, {multiplier, basis?}>>`; rates `{scope:{default?, stages?, levels?}}` with `limits` and optional `assistant` from `loadRates`; a level is `'small' | 'medium' | 'large' | null`.
- Errors: actions return `{stdout:'', stderr, exitCode}` (`fail()` in actions.mjs); unreadable files and bad lines are skipped by empty `catch`; rates and adjustments file problems return `{error}` naming file, scope or intent and field; unmatched adjustment entries are `Warning:` lines on stderr.
- Every function takes folders as arguments (`startDir`, `sessionsRoot`), so tests use temp folders; the bin script supplies `process.cwd()` and `~/.kiro/sessions`. Table layout uses per-formatter `line()` helpers with padEnd/padStart widths computed from the cell texts.
- Options: `cli.main` has one loop per action; `pathOption` (for `--rates-file`, `--adjust-file`) and `valueOption` (`--assistant`, `--timeout`, `--intent` in `adjust`) are the shared readers; the flag `--no-llm-adjust` is the constant `NO_ADJUST`; options are passed down as `{ratesFile, adjustFile, noAdjust}`.
- Imports flow one way: bin -> cli -> actions -> project/exportfile/intents/rates/complexity/adjust/assistant/changes -> lib; `rates -> complexity`, `intents -> lib, rates, adjust`, `assistant -> adjust`, `project -> lib, rates, adjust, changes`. No cycles.
Exports and signatures: see api-documentation.md.

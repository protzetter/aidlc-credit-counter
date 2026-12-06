# Code Structure
## Layout
```
aidlc-stage-credits/
  package.json              Configuration (ESM, bin entry, engines node>=22, test script, version 1.5.0)
  SKILL.md                  Skill definition: run steps, options, "Writing the adjustments file" procedure
  README.md                 Documentation (usage, rates, complexity, content-adjusted hours)
  bin/aidlc-stage-credits.mjs   Entry: the only file that prints and sets the exit code
  src/cli.mjs               Controller: argument parsing, usage text, tool version
  src/actions.mjs           Service: runReport, runExport, runCombine, runArtifacts, adjustHours, combineHours, levelOfIntent
  src/project.mjs           Data access: project root, space, intents, scopes, audit text, requirement-ID count, sessions, credit records, adjustments file, artifact files, git history, file writes (read-only)
  src/lib.mjs               Utility: pure parsing (windows incl. STAGE_SKIPPED), one-intent attribution and table
  src/intents.mjs           Utility: pure all-intents attribution, hours computation, headline and table
  src/rates.mjs             Config: built-in manual-hours table (small/large levels), rates file load and validation
  src/complexity.mjs        Utility: complexity points and level (pure)
  src/adjust.mjs            Utility: adjustments-file parse, multiplier clamp, apply to hours (pure)
  src/changes.mjs           Utility (untracked, new): file writes from session text, git log parse, changed files per window, change location (pure)
  src/exportfile.mjs        Utility: export object (v4), JSON/CSV write and read, validation (pure)
  test/*.test.mjs           Tests: actions, adjust, artifacts, cli, complexity, credits, exportfile, figures, hours, intents, project (about 113 cases)
  test/fixtures/real-sample/  Anonymized records, windows and expected figures (JSON)
.github/workflows/          test.yml (npm test in aidlc-stage-credits, Node 22), release.yml (not opened)
OUTCOMES.md                 Record of the first version
```
Everything else at the root belongs to AI-DLC and is out of scope. The optional rates and adjustments files live outside the package at `aidlc/stage-credits-rates.json` and `aidlc/stage-credits-adjustments.json` in the user's project. Uncommitted at scan time: modified README, SKILL, actions, adjust, cli, lib, project and three tests, plus new `src/changes.mjs`.
## Patterns
- Functional core, thin I/O layer; named exports only; JSDoc on most exports; business-rule tags (BR, FR, NFR) in comments and test names.
- Times are epoch milliseconds; windows are `{stage,start,end}`, records `{timestamp,credits}`; one-intent totals `{stages:[{stage,credits}], outside, total}`; all-intents totals `{rows:[{intent,stage,credits}], outside, total}`; hours rows `{intent,scope,level,stage,manual,actual,saved,noRate}` and, after `applyAdjustments`, also `{multiplier,clamped,adjManual,adjSaved}`; hours totals add `adjManual, adjSaved, clampedCount`.
- Adjustments are `Map<intent, Map<stage, {multiplier}>>`; rates `{scope:{default?, stages?, levels?}}` with `limits` from `loadRates`; a level is `'small' | 'medium' | 'large' | null`.
- Errors: actions return `{stdout:'', stderr, exitCode}` (`fail()` in actions.mjs); unreadable files and bad lines are skipped by empty `catch`; rates and adjustments file problems return `{error}` naming file, intent and stage; unmatched adjustment entries are `Warning:` lines on stderr.
- Every function takes folders as arguments (`startDir`, `sessionsRoot`), so tests use temp folders; the bin script supplies `process.cwd()` and `~/.kiro/sessions`. Table layout uses per-formatter `line()` helpers with padEnd/padStart widths.
- Options: `cli.main` has one loop per action; `pathOption` is the shared reader for `--rates-file` and `--adjust-file`; the flag `--no-llm-adjust` is the constant `NO_ADJUST`; options are passed down as `{ratesFile, adjustFile, noAdjust}`.
- Imports flow one way: bin -> cli -> actions -> project/exportfile/intents/rates/complexity/adjust/changes -> lib; `rates -> complexity`, `project -> rates, adjust, changes`. No cycles.
Exports and signatures: see api-documentation.md.

# Code Structure
## Layout
```
aidlc-stage-credits/
  package.json              Configuration (ESM, bin entry, engines node>=22, test script, version 1.4.0)
  SKILL.md                  Skill definition (static/doc)
  README.md                 Documentation
  bin/aidlc-stage-credits.mjs   Entry: the only file that prints and sets the exit code
  src/cli.mjs               Controller: argument parsing, usage text, tool version
  src/actions.mjs           Service: runReport, runExport, runCombine, combineHours, levelOfIntent (returns stdout, stderr, exitCode)
  src/project.mjs           Data access: project root, space, intents, scopes, audit text, requirement-ID count, sessions, credit records (read-only)
  src/lib.mjs               Utility: pure parsing, one-intent attribution and table
  src/intents.mjs           Utility: pure all-intents attribution, hours computation, headline and table
  src/rates.mjs             Config: built-in manual-hours table (with small/large levels), rates file load and validation, per-stage fallback
  src/complexity.mjs        Utility: complexity points and level (pure)
  src/exportfile.mjs        Utility: export object (v3), JSON/CSV write and read, validation (pure)
  test/*.test.mjs           Tests: actions, cli, complexity, credits, exportfile, figures, hours, intents, project (79 cases)
  test/fixtures/real-sample/  Anonymized records, windows and expected figures (JSON)
.github/workflows/          test.yml, release.yml (CI, outside the focused scan)
OUTCOMES.md                 Record of the first version
```
Everything else at the root belongs to AI-DLC and is out of scope. The optional rates file lives outside the package at `aidlc/stage-credits-rates.json` in the user's project.
## Patterns
- Functional core, thin I/O layer; named exports only; JSDoc on most exports; business-rule tags (BR, FR, NFR) in comments and test names.
- Times are epoch milliseconds; windows are `{stage,start,end}`, records `{timestamp,credits}`; one-intent totals are `{stages:[{stage,credits}], outside, total}`; all-intents totals are `{rows:[{intent,stage,credits}], outside, total}`; hours rows are `{intent,scope,level,stage,manual,actual,saved,noRate}` and hours totals `{manual,actual,saved,noRateCount,noComplexityCount}`.
- Rates are `{scope:{default?, stages?:{stage:hours}, levels?:{small|large:{default?, stages?}}}}`; `loadRates` also returns `limits` `{small_max, medium_max}`; fallback chain in `resolveHours`.
- A level is `'small' | 'medium' | 'large' | null`; null means "no complexity" (medium figures). Levels travel as a Map or object keyed by intent name.
- Errors: actions return `{stdout:'', stderr, exitCode}` (`fail()` in actions.mjs); unreadable files and bad lines are skipped by empty `catch`; rates file problems return `{error}` naming file, scope, level and stage.
- Every function takes folders as arguments (`startDir`, `sessionsRoot`), so tests use temp folders; the bin script supplies `process.cwd()` and `~/.kiro/sessions`. Table layout is built by per-formatter `line()` helpers with padEnd/padStart widths.
- Imports flow one way: bin -> cli -> actions -> project/exportfile/intents/rates/complexity -> lib; `rates -> complexity` (`DEFAULT_LIMITS`), `project -> rates` (`DEFAULT_SCOPE`). No cycles.
Exports and signatures: see api-documentation.md.

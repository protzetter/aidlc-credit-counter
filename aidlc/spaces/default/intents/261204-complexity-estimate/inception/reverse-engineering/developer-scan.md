## Developer Code Scan Results

Focused scan (Minimal depth) of a STALE store for intent `complexity-estimate`. Head commit 5dddda6a1c7a4454e1b0ea0ffce42ffd7cf430c5 (1.3.0).

### Scan Coverage
- **Analyzed deeply**:
  - aidlc-stage-credits/src/ (lib, intents, project, exportfile, actions, cli, rates)
  - aidlc-stage-credits/test/ (actions, cli, credits, exportfile, figures, hours, intents, project tests; fixtures/real-sample listed only)
- **Skimmed only**:
  - aidlc-stage-credits/package.json, README.md, SKILL.md (read for context)
  - .github/workflows/test.yml (head only)
  - aidlc-stage-credits/bin/ (listed; prior knowledge kept)
  - aidlc-stage-credits/test/fixtures/real-sample/ (listed, not opened)
- **Left out**: .kiro/, aidlc/ (AI-DLC install and workspace); no build output or dependency folders exist.

### Packages Found
- aidlc-stage-credits — npm package (private, v1.3.0) — JavaScript ESM — CLI plus Kiro skill that reports credits per AI-DLC stage and estimates hours saved.

### Build System
- **Type**: none (plain Node ESM, `node --test`)
- **Config Files**: aidlc-stage-credits/package.json
- **Build Dependencies**: none

### APIs Discovered
- CLI — cli.mjs `main` — actions `report` (default), `export`, `combine`; options `--intent`, `--person`, `--force`, `--rates-file`.
- Export file format v2 (JSON and CSV; v1 still readable) — exportfile.mjs.
- Rates file JSON `{scope:{default, stages:{stage:hours}}}` — rates.mjs, at `aidlc/stage-credits-rates.json` or `--rates-file`.
- Internal exports per module (see source).

### Frameworks & Libraries
- Node.js >= 22 built-ins only (node:fs, node:os, node:path, node:test, node:assert/strict). No third-party packages.

### Test Coverage
- **Test Directories**: aidlc-stage-credits/test/
- **Test Frameworks**: node:test
- **Coverage Config**: absent. About 68 cases (actions 19, hours 12, project 9, intents 7, cli 6, credits 6, exportfile 6, figures 3).

### Code Quality Indicators
- **Linting**: none found
- **CI/CD**: .github/workflows/test.yml (npm test, Node 22); release.yml not read
- **Documentation**: README.md and SKILL.md describe the hours feature; JSDoc on exports; FR/BR tags in comments and test names

### Technical Debt Signals
- Two attribution paths (`attribute` in lib.mjs, `attributeIntents` in intents.mjs) repeat the window-matching loop; `report` ends open windows at the audit's last time, `export` at `now` (collectRun passes `now` for credits but not for elapsed hours).
- Two outside labels: `outside a stage` (lib) and `outside any stage` (intents).
- `rates.mjs` TABLE comment points to "Appendix A of the requirements" of an earlier intent; hours are hard-coded per stage and scope.
- Bare `catch {}` skips unreadable files silently.
- Dependence on undocumented Kiro session format and AI-DLC audit/intents.json layout.

## Handoff Summary
- **Intent-relevant finding**: The "work without AI-DLC" estimate today is purely manual hours per stage: `rates.mjs` TABLE (stage x express/poc/refactor/default, lines ~9-45) plus `SCOPE_DEFAULTS`, resolved by `resolveHours(rates, scope, stage)` (fallback chain stage, scope default, default-scope stage, default-scope default, else no rate). `computeHours` (intents.mjs) sums manual - actual elapsed per intent and stage; scope comes only from `readIntentScopes` (project.mjs) reading `intents.json` `scope`. Hours reach the output through `hoursHeadline`/`formatWithHours` (intents.mjs), `reportText` and `combineHours` (actions.mjs), and the v2 export (`buildExport` stores scope and `elapsed_hours` per stage, never manual hours). No complexity signal (size of change, units, files, requirements, credits) is read anywhere; credits are not used in the estimate. A complexity-based estimate would plug in at `resolveHours`/`computeHours` and needs a new input per intent, and for `combine` anything it needs must be carried in the export (v3) because combine has no access to other people's intents.
- **Risks / follow-up**: (1) Tests pin exact table layout, headline text, CSV columns and the package version (cli.test.mjs asserts 1.3.0; hours.test.mjs pins v2 columns, `format_version: 3` is the "newer" refusal), so changes ripple. (2) `combine` recomputes manual hours from rates and the export's scope; a v1 export is left out of hours. (3) README, SKILL.md and CLI USAGE all describe the hours headline and must be updated together. (4) README says the figure check is unconfirmed, but `test/fixtures/real-sample/expected.json` has `confirmed_by_hand: true` (README is stale on this point).

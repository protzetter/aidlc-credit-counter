# Code Generation Plan: Claude Code usage in aidlc-stage-credits

## Summary

- Builds: a Claude Code usage reader, a Claude model price table with exact dollar sums, a combined Kiro and Claude Code report, export format version 6 with `combine`, and the dashboard and explanation-block changes
- Touches: `aidlc-stage-credits/bin`, `src/` (2 new modules, 10 changed), `dashboard/src/` (5 components and `model.js`), the committed `dashboard/dist/` build, `test/` and `dashboard/test/`, the package `README.md`, `SKILL.md` and `package.json`
- Tests: about 75 new tests (unit tests per component plus integration tests for the collection, export and report boundaries), and the existing 24 test files plus 2 dashboard tests stay green apart from expectations that change on purpose

## Inputs

Design: `functional-design/functional-spec.md`, `rules.md` (BR1.1 to BR7.1), `entities.md`, `frontend-components.md`, `traceability.json`. Requirements: `requirements.md` (FR1 to FR6, NFR1 to NFR6). Baseline: the code knowledge base at `aidlc/spaces/default/codekb/aidlc-credit-counter/`. No Units, Domain Design or Contract Design exist in this plan, so this is one iteration for the whole change (zero-Unit work: no `source-manifest.json`).

Testing Contract: methodology `test-after`, ordering "implement each applicable testable layer, then write and run that layer's tests"; strategy Standard; scope `refactor` adds no new-test floor and the existing suite must stay green. The unit-scoped commands are in `unit-test-instructions.md`.

## Decisions made in this plan

The approved design left open points that the reviewer flagged. This plan settles them; each is a deviation from or addition to `rules.md`, and the person sees it here before anything is built.

- **Repeated message ids (R-01, BR1.5).** Claude Code writes the same message several times while streaming, with growing counts. Per (session id, message id), the line with the highest output token count wins; ties go to the later line. A resumed session copied into a second file counts once, because the key is the session id plus the message id, not the file. The earlier statement in the spec that repeats were not seen is wrong and is corrected in `code-summary.md`.
- **Money unit (R-02, BR2.2).** Prices are decimals with up to 6 decimals per million tokens. A price in those units times a token count is a whole number of pico-dollars (1e-12 dollars), so sums are exact BigInt values in pico-dollars. Kiro credits times the credit cost is converted once into pico-dollars by rounding to the nearest pico-dollar, then added. Cents are rounded half up only when shown. The JSON export carries pico-dollars as strings.
- **Empty records (R-03).** An assistant line whose known token counts are all 0 (this includes the `<synthetic>` model lines) is not a usage record: it is ignored and counts for nothing, including `unpriced_records`.
- **Incomplete records (R-04).** A record with an unknown token kind adds to `incomplete_records`; any figure with incomplete records is labelled `partial` like one with unpriced records, with both counts shown; version 6 carries `claude_incomplete_records`.
- **Session folder rule (R-05, BR1.2).** Each record is judged by its own working folder: it counts when that folder, normalised by removing trailing slashes, equals the project root or lies inside it (compared as written, case-sensitive, no symlink resolution). All `.jsonl` files in a candidate folder and its subfolders (to depth 3, for subagent files) are read.
- **Older exports in combine (R-06, BR4.3).** An export of version 1 to 5 has no credit cost; `combine` uses the credit cost of the machine running it for those, and prints one note when exports carry different price table dates.
- **calibrate (R-07, BR3.7).** `calibrate` uses the shared collection step and its no-data stop and counts the file writes of both tools for COCOMO lines. Tokens and dollars play no part in it.
- **Claude Code file writes (R-08, BR6.1).** Only tool calls named Write, Edit, MultiEdit that carry the written text count, and a call whose matching result is marked as an error does not count. Lines are counted from the new text (gross); with `cocomo.lines: net` the lines of the replaced text are taken off, as for Kiro. No such calls exist in the sessions checked on this machine, so the code is tested on hand-made records and a session without such calls shows `n/a`.

## Steps

### Part A: Structure and test runner

- [x] **Step 1: Project structure.** Create `src/prices.mjs`, `src/claude.mjs` and `src/usage.mjs` as empty module shells with their exports named, add the fixture folder `test/fixtures/claude-sample/` (hand-made session files, no real prompts, three sessions: a normal one, one with repeated message ids that differ, one with bad lines, `<synthetic>` lines and an unfinished last line) and `test/fixtures/claude-sample/expected.json` with figures worked out by hand. (BR1.3, BR1.5, BR2.4)
- [x] **Step 2: Verify the test runner.** Run `node --test` on the existing suite from `aidlc-stage-credits/` to record the baseline (24 test files plus 2 dashboard tests), and record the unit-scoped command pattern in `unit-test-instructions.md`. (NFR4)

### Part B: Data model and money (pure functions)

- [x] **Step 3: Price table and exact money.** Implement in `src/prices.mjs`: the built-in table (model prefixes with input, output, cache_write_5m, cache_write_1h, cache_read, with a source and an as-of date taken from Anthropic's published price list at build time and written in the file header), `parsePrices` for the reserved `prices` rates key (numbers of zero or more, at most 6 decimals, refused with a message naming file, model prefix and field), longest-prefix `priceFor(model)`, `costPico(tokens, price)` as BigInt, `kiroPico(credits, creditCost)`, `formatDollars(pico)` (cents, half up) and `PRICE_ORIGIN`. (BR2.1, BR2.2, BR2.3, BR2.4, FR2.1, FR2.2, FR2.3, FR2.4, FR2.5)
- [x] **Step 4: Tests for Step 3 (`test/prices.test.mjs`).** Exact sums at 6 decimals, longest prefix wins, unknown model gives no price, bad `prices` entries refused with file/prefix/field, half-up cents, Kiro credits conversion, BigInt sums past 9 million dollars.

### Part C: Data access (repository layer)

- [x] **Step 5: Claude Code line parser.** Implement in `src/claude.mjs`: `parseClaudeLine` (assistant records with usage to `{time, sessionId, recordId, model, tokens by kind, cwd, sidechain}`; unknown kinds stay unknown), `dedupeRecords` by (session id, message id) with the highest-output-wins rule, `isEmptyRecord`, `parseClaudeWrites` for Write, Edit and MultiEdit tool calls and their results (gross and net lines), and counters for skipped lines. (BR1.3, BR1.5, BR1.6, BR6.1, FR1.3, FR1.5, FR1.6, FR6.1)
- [x] **Step 6: Tests for Step 5 (`test/claude.test.mjs`).** Normal record, repeated ids with different counts, missing and non-numeric counts, `<synthetic>` and all-zero lines ignored, unfinished last line, invalid JSON counted, write calls with and without error results, gross against net.
- [x] **Step 7: Session discovery and streaming read.** Add to `src/project.mjs` (and use from `src/usage.mjs`): `findClaudeSessions(claudeRoot, projectRoot)` (subfolders whose names start with the project root written with every non-alphanumeric character as a dash; all `.jsonl` files to depth 3), `readClaudeUsage` that reads each file line by line without holding it in memory and judges each record by its own working folder, and the one warning for skipped files and lines. Add `collectUsage({sessionsRoot, claudeRoot, projectRoot})` in `src/usage.mjs` that returns per tool the records and file writes and applies the no-data stop. (BR1.1, BR1.2, BR3.7, BR3.8, BR7.1, FR1.1, FR1.2, FR3.7)
- [x] **Step 8: Tests for Step 7 (`test/usage.test.mjs`).** Project folder and subfolder match, other project left out, a session that changes folder, a symlink-free spelling, unreadable file skipped with one warning, neither tool present gives the error naming both folders and exit code 1, one tool present gives no mention of the other, and a generated 100 MB folder read in 10 seconds or less.

### Part D: Business logic (attribution, cost, hours stay untouched)

- [x] **Step 9: Attribution with a source.** In `src/intents.mjs` and `src/lib.mjs`, attribute records of both tools to the stage windows by the existing rule, producing per tool stage usage (credits, tokens by kind, pico-dollars, unpriced and incomplete counts, per-model usage) and per-intent cost with the grand total in pico-dollars and the `partial` flag; keep every hours function as it is. (BR1.4, BR2.3, BR3.2, BR3.3, BR3.5, BR3.6, BR3.9, FR1.4, FR3.2, FR3.3, FR3.5, FR3.6)
- [x] **Step 10: COCOMO lines from both tools.** In `src/changes.mjs` and `src/actions.mjs` (`stageSizes`), count the file writes of both tools by the same windows and excluded folders; a stage with no counted lines stays `n/a`. (BR6.1, FR6.1, FR6.2)
- [x] **Step 11: Tests for Steps 9 and 10 (`test/intents.test.mjs`, `test/hours.test.mjs`, `test/figures.test.mjs`).** Both tools in one window, a record in no window, one tool absent gives `n/a` not 0, partial flag with unpriced and incomplete counts, hours figures identical with and without Claude Code data, Claude Code writes counted in COCOMO and absent writes give `n/a`.

### Part E: Report, rates and the explanation block (API layer)

- [x] **Step 12: Rates and labels.** In `src/rates.mjs` add the reserved `prices` key (merged per prefix over the built-in table, a file with only reserved keys keeps the built-in hours) and in `src/labels.mjs` the words for tokens, dollars (est.), total dollars (est.), partial and no price. (BR2.1, BR5.2, FR2.1, FR2.5, FR5.2)
- [x] **Step 13: Report model and text.** In `src/intents.mjs` (`reportModel`, `formatWithHours`, `formatIntentsReport`), `src/lib.mjs` (`formatReport`) and `src/actions.mjs` (`collectReportRun`, `runReport`, `reportText`) show Kiro columns when Kiro data exists, Claude Code columns when Claude Code data exists, the total dollars column always, the subtotals and TOTAL per tool plus the grand total, the cost line under the hours headline, and `partial` with counts. Route `runReport`, `runDashboard`, `runExport` and `runCalibrate` through `collectUsage`, and pass the Claude Code root from `bin/aidlc-stage-credits.mjs` and `cli.main` (`env.claudeRoot`, default the Claude Code projects folder in the home folder). (BR3.1, BR3.2, BR3.3, BR3.4, BR3.5, BR3.7, BR3.8, BR3.9, FR3.1, FR3.2, FR3.3, FR3.4, FR3.5, FR3.7)
- [x] **Step 14: Explanation block.** In `src/explain.mjs` add the part on Claude Code figures (tokens source, pricing, price table origin and as-of date, how to change it, no price, partial, n/a, the credit cost) shown only when Claude Code data exists, in text and HTML. (BR5.3, FR5.3)
- [x] **Step 15: HTML pages.** In `src/html.mjs`, `src/charts.mjs` and `reportHtml`/`combineHtml` add the tool figures to the summary table and charts (credits, tokens, dollars per intent), with text titles and descriptions. (BR5.2, FR5.1, FR5.2)
- [x] **Step 16: Tests for Steps 12 to 15 (`test/rate-table.test.mjs`, `test/money.test.mjs`, `test/explain.test.mjs`, `test/html.test.mjs`, `test/actions.test.mjs`, `test/cli.test.mjs`, `test/credits.test.mjs`).** Existing expectations that change on purpose are updated in the same files (column heads, the cost line, labels); new tests: Kiro-only output keeps its figures and gains only the total dollars column and cost line, Claude-only report works and does not mention Kiro, mixed report, partial labels, explanation block part present and absent, `prices` in a rates file, bad `prices` refused, and `calibrate` through the shared collection.

### Part F: Export and combine (repository and API boundary)

- [x] **Step 17: Export version 6.** In `src/exportfile.mjs` add version 6 (builder, validator, JSON and CSV forms, reader for versions 1 to 6, older tool refusal text names the version) carrying per stage tokens, pico-dollars as strings, unpriced and incomplete counts, per-model figures in JSON only, and once at the top the credit cost and the price table as-of date; no paths, session ids or prompts. (BR4.1, BR4.2, FR4.1, FR4.2, FR4.4)
- [x] **Step 18: combine.** In `src/actions.mjs` (`runCombine`, `combineHours`, `combineSectionText`, `combineHtml`) read version 6 beside older versions, sum exported tokens and pico-dollars, use the local credit cost for older exports, show per person and team totals, mark `partial`, and print the one note when price table dates differ. (BR4.3, FR4.3)
- [x] **Step 19: Tests for Steps 17 and 18 (`test/exportfile.test.mjs`, `test/actions.test.mjs`).** Round trip of version 6 in JSON and CSV, version 1 to 5 files still read, a version 7 file refused, forbidden fields absent, strict CSV width, combine with mixed versions, partial across exports, and the different as-of dates note.

### Part G: Frontend (dashboard)

- [x] **Step 20: Dashboard data.** In `src/dashboard.mjs` (`buildDashboardData`) add per intent and per stage credits, tokens, dollars, unpriced, incomplete, grand total, partial and the model lists, and at the top the credit cost and the tools present. (BR5.1, FR5.1)
- [x] **Step 21: Dashboard app.** In `dashboard/src/` change `model.js` (formatters, `n/a`, partial label, sort by total dollars), `Header.jsx`, `IntentCard.jsx`, `IntentList.jsx`, `IntentDetail.jsx` (stage columns and a keyboard-operable models control) and `styles.css` as in `frontend-components.md`, with `data-testid` attributes on the new interactive elements. (BR5.1, BR5.2, FR5.1, FR5.2, FR5.4)
- [x] **Step 22: Tests for Steps 20 and 21 (`test/dashboard.test.mjs`, `test/dashboard-command.test.mjs`, `dashboard/test/model.test.mjs`, `dashboard/test/frame.test.mjs`).** Data shape with one tool and with both, `n/a` rules, sort by total dollars, partial label text, the models control reachable by keyboard in the frame test, and the explanation text in the page.
- [x] **Step 23: Rebuild the committed bundle.** Run `npm install --prefix aidlc-stage-credits/dashboard` and `npm run build --prefix aidlc-stage-credits/dashboard` so `dashboard/dist/app.js` and `app.css` match the new source. These two commands are named here and run as written.

### Part H: Configuration, documentation and traceability

- [x] **Step 24: Package files.** Update `aidlc-stage-credits/package.json` (version 1.16.0, no new dependency) and `aidlc-stage-credits/README.md` and `aidlc-stage-credits/SKILL.md` (Claude Code source, columns, `prices` key, export version 6, the explanation block, the Kiro-only wording that must change); the repository root `README.md`, `docs/` and `PRODUCT.md` stay as they are unless the person asks. The person already owns these package files; the changes are named here for approval. (FR5.3, FR5.2)
- [x] **Step 25: Full suite.** Run the full package suite (`npm test --prefix aidlc-stage-credits`) and record the counts against the Step 2 baseline in `code-summary.md`.
- [x] **Step 26: Code summary and traceability.** Write `code-summary.md` (files, decisions above, tests written, anything not run, deviations, the corrected repeated-id note) and `traceability.json` through `aidlc engine sensor-traceability --stage code-generation --output-path <path> --write-upstream`, setting each FR row to `OK` with one existing implementation or test file.

## Requirement coverage

| Requirement | Steps |
|-------------|-------|
| FR1.1 to FR1.6 | 5, 6, 7, 8 |
| FR2.1 to FR2.5 | 3, 4, 12, 16 |
| FR3.1 to FR3.7 | 9, 11, 13, 16 |
| FR4.1 to FR4.4 | 17, 18, 19 |
| FR5.1 to FR5.4 | 14, 15, 20, 21, 22, 24 |
| FR6.1, FR6.2 | 5, 10, 11 |
| NFR1 | 4, 6, 8, 11 |
| NFR2, NFR3, NFR4, NFR5 | 2, 13, 16, 25 |
| NFR6 | 7, 8 |

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "refactor",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:660339547af66f012d8298de63f895cfcce600f8fe1ca4ab82be64618d9cf361",
  "contract_sha256": "sha256:f07680fc39b21fa9bd40e895ce92def548ebf81ccd6d3791ae7e0fafb590adba"
}
```

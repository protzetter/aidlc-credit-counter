# Code Generation Plan: `adjust` command

## Summary

- Builds: an `aidlc-stage-credits adjust` command that gathers the stage evidence, asks a command-line assistant for one multiplier per stage, checks the reply and writes the adjustments file, with a `--yes` consent step
- Touches: `aidlc-stage-credits/src/` (new `assistant.mjs`; `actions.mjs`, `adjust.mjs`, `project.mjs`, `rates.mjs`, `cli.mjs`), `test/` (new `assistant.test.mjs`, `fake-assistant.mjs`; updates to `adjust.test.mjs`, `actions.test.mjs`, `cli.test.mjs`), `package.json`, `README.md`, `SKILL.md`
- Tests: about 16 new unit tests, one or more per requirement group, using a small program in the test folder as the assistant; the existing tests stay green

## Assumptions

- No data-model elements beyond the requirements. The rates file gains one optional top-level field, `assistant` (a command, as text or a list), asked for by FR3.1. The adjustments file format does not change (FR1.3).
- The assistant command given with `--assistant` is split on spaces, with no shell and no quoting (A1 of the requirements); a command whose path holds a space goes in the rates file as a list.

## Steps

Zero-Unit express work: one implementation iteration; code goes to `aidlc-stage-credits/`. Methodology: test-after (implement a layer, then write and run its tests). Test runner: `node --test` (existing), commands scoped in `unit-test-instructions.md`.

- [x] Step 1 (Skeleton): add `aidlc-stage-credits/src/assistant.mjs` (empty exports); no new dependencies (the process is started with built-in `node:child_process`). Traces: NFR4.
- [x] Step 2 (Runner): run the existing suite green before any change and record the exact scoped commands. Traces: NFR1, NFR3.
- [x] Step 3 (Evidence, implement): in `actions.mjs`, split `runArtifacts` into a function that gathers the per-stage evidence as data (`collectStageEvidence`: intent, scope, level, and per stage the files, changed files with lines, commits, later and uncommitted changes) and the existing text formatting, so `artifacts` prints exactly what it prints today. A stage with no files, commits or changed files is marked without readable artifact. Traces: FR2.1 to FR2.3, NFR1.
- [x] Step 4 (Evidence, tests): `artifacts` output is byte-for-byte what it was for the existing fixtures; the evidence data holds no file contents. Traces: FR2.3, NFR1.
- [x] Step 5 (Reply and file, implement): in `adjust.mjs`, `extractReply(text, asked)` finds the JSON in the reply (plain, in a fenced block, or surrounded by prose), checks that every intent and stage is one that was asked about and that each multiplier is a positive number and each `basis` a list of text, and returns the entries or an `{error}`; `mergeAdjustments(existing, computed)` replaces the entries of the stages the reply covers and keeps every other entry and intent; `serializeAdjustments(map)` writes `format_version` 1 with intents and stages in sorted order, `multiplier` then `basis`. In `project.mjs`, `writeAdjustments(file, text)` writes a temporary file beside it and renames it. Traces: FR3.4, FR3.5, FR5.1, FR5.2, NFR2.
- [x] Step 6 (Reply and file, tests): a plain, a fenced and a prose-wrapped reply are read; no JSON, an unknown stage, an unknown intent, a zero, negative or text multiplier and a bad `basis` change nothing and give a message; an out-of-range multiplier is accepted and later limited and marked; merging keeps hand-written entries for other stages and intents and replaces the covered ones; the same input writes identical bytes twice; a failed write leaves the old file whole. Traces: FR3.4, FR3.5, FR5.1, FR5.2, NFR2.
- [x] Step 7 (Assistant, implement): in `assistant.mjs`, `splitCommand(text)` (split on spaces, no shell, no quoting; empty is refused), `buildPrompt(evidence)` (fixed text: the evidence of FR2, the rate-table hours, the meaning of 1.0, above 1 and below 1, the limits 0.25 to 4.0, and the exact JSON reply format), and `runAssistant({ command, prompt, timeoutMs })` using `spawnSync` with the prompt on standard input, no shell, a time limit, and a message for a missing program, a non-zero exit and a time-out. In `rates.mjs`, `parseRates` accepts an optional top-level `assistant` (non-empty text, or a non-empty list of text) and `loadRates` returns it. Traces: FR3.1 to FR3.3, NFR4, NFR6.
- [x] Step 8 (Assistant, tests): `splitCommand` splits and refuses empty; the prompt holds the evidence, the rule for 1.0, the limits and the reply format and no file contents; `runAssistant` against `test/fake-assistant.mjs` returns its reply, reads the prompt from standard input, reports a missing program, a failing exit and a time-out; the command line is never given to a shell (a command holding `;` is passed as a plain argument); a rates file with `assistant` as text or a list is read and a bad value is refused naming the file. Traces: FR3.1 to FR3.3, NFR6.
- [x] Step 9 (Command, implement): in `actions.mjs`, `runAdjust({ startDir, sessionsRoot, intents, all, adjustFile, ratesFile, assistant, timeout, yes })`: find the intents (the active one, `--intent` names, or `--all`; an unknown name is refused as `artifacts` does); load the rates (a bad file stops it) and read the adjustments file (a bad file stops it before anything is started); collect the evidence and rate-table hours; skip stages without readable artifact and count them; print what will be sent (intents and stages, number of files and commits, the command and where it came from); without `--yes` stop there with exit code 0 and write nothing; with `--yes` run the assistant, check the reply, merge, write, and print the file path, the numbers of FR6.1 (adjusted, limited, skipped) and one line per stage with the old multiplier or `none`, the new one and the first `basis` line, then say that `report` shows the adjusted figures as an estimate. With no assistant set it refuses and says how to set one. Traces: FR1.1 to FR1.3, FR2.2, FR3.1, FR4.1 to FR4.3, FR5.3, FR6.1, FR6.2.
- [x] Step 10 (Command, tests): a run with `--yes` and the fake assistant writes the file with the stage multipliers and basis; without `--yes` it prints what would be sent, exits 0 and does not start the assistant (the fake leaves a marker file that is absent); `--intent` and `--all` choose intents and an unknown intent is refused; stages without readable artifact are skipped and counted; with no assistant set it refuses with the way to set one; the `--assistant` flag beats the rates file; an invalid existing adjustments file stops it before the assistant starts and is left untouched; a bad reply writes nothing and exits non-zero; hand-written entries of other stages stay; `report`, `export`, `combine` and `artifacts` start no program (the fake's marker stays absent). Traces: FR1.1 to FR1.3, FR2.2, FR3.1, FR3.5, FR4.1 to FR4.3, FR5.1, FR5.3, FR6.1, NFR1, NFR5.
- [x] Step 11 (CLI, implement): in `cli.mjs`, the `adjust` action with `--intent`, `--all`, `--adjust-file`, `--rates-file`, `--assistant`, `--timeout` and `--yes` (also the `=` forms); unknown options and missing values are refused with `USAGE`; `USAGE` lists the command. Traces: FR1.4.
- [x] Step 12 (CLI, tests): every option is read in both forms; a missing value, a non-number `--timeout` and an unknown option are refused with `USAGE`; `USAGE` names `adjust`. Traces: FR1.4.
- [x] Step 13 (Version and docs): bump `package.json` (and the version asserted in `cli.test.mjs`) to 1.6.0; document in `README.md` and `SKILL.md` the command, its options, the assistant setting (flag and rates file `assistant`), the `--yes` consent step and what is sent; in `SKILL.md` make the section "Writing the adjustments file" point to `adjust` and keep the hand route only for a person who asks for it. Traces: FR7.1, FR7.2.
- [x] Step 14 (Full run): run the whole suite and `npm pack --dry-run`; every requirement FR1 to FR7 has a test. Traces: NFR3.

## Requirement to step traceability

| Requirement | Steps |
|---|---|
| FR1.1 to FR1.3 | 9, 10 |
| FR1.4 | 11, 12 |
| FR2.1 to FR2.3 | 3, 4, 9, 10 |
| FR3.1 to FR3.3 | 7, 8, 9, 10 |
| FR3.4, FR3.5 | 5, 6, 10 |
| FR4.1 to FR4.3 | 9, 10 |
| FR5.1, FR5.2 | 5, 6, 10 |
| FR5.3 | 9, 10 |
| FR6.1, FR6.2 | 9, 10 |
| FR7.1, FR7.2 | 13 |
| NFR1 | 2, 3, 4, 10 |
| NFR2 | 5, 6 |
| NFR3 | 2, 14 |
| NFR4 | 1, 7 |
| NFR5 | 10 |
| NFR6 | 7, 8 |

## Files outside the build that the person owns

`aidlc-stage-credits/README.md` and `aidlc-stage-credits/SKILL.md` were in the project before this work; Step 13 changes them because the requirements ask for the new command to be documented (FR7.1). The root `README.md`, `LICENSE`, `OUTCOMES.md`, `AGENTS.md` and `.gitignore` are not touched. The working tree also holds uncommitted package changes from other work (for example `src/changes.mjs`); this work builds on them as they are and does not revert them.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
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
  "input_sha256": "sha256:cff7d75ead70300a3346098ff62caa3129571437ff17d6c28091c2ae9e854e86",
  "contract_sha256": "sha256:8dc162b647d4a0393008077356256bc796702bc876b60dcef87cbd9e02362c9f"
}
```

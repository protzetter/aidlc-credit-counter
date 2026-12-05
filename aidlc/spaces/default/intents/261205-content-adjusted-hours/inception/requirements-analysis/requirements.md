# Requirements: content-adjusted manual hours

## Intent Analysis

- **Goal:** make each stage's manual-hours estimate react to the work that was actually done in that stage, not only to its scope and complexity bucket, while keeping the static rate-table figure as an auditable baseline. [desc]
- **Type:** enhancement of the existing `aidlc-stage-credits` tool (brownfield, version 1.4.0).
- **Scope:** multi-component inside one package: rates and hours computation, report output, export and combine, CLI, skill instructions.
- **Complexity:** standard. One new input file, one new export version, one new helper command, extra report columns.

How it works, in one line: a separate step (Kiro, guided by `SKILL.md`) reads each stage's artifact and writes per-stage multipliers into an adjustments file. The tool reads that file, clamps each multiplier, and shows the adjusted manual hours beside the rate-table figure. [Q1] [Q2]

## Functional Requirements

### FR1. Rate-table floor stays unchanged

- **FR1.1** The tool shall keep computing the rate-table manual hours per stage exactly as today (`resolveHours(rates, scope, stage, level)`), for every stage, whether or not adjustments exist. [desc]
  - Given an intent with no adjustments file, when `report` runs, then every rate-table figure, the totals and the hours headline equal today's output for the same data.
- **FR1.2** With no adjustments file, or with the adjustment switched off (FR3.3), the report shall show the adjusted figure equal to the rate-table figure. [desc]

### FR2. Adjustments file

- **FR2.1** The tool shall read per-stage multipliers from an adjustments file: by default `aidlc/stage-credits-adjustments.json` in the project, replaced by `--adjust-file <path>`, the same way `--rates-file` replaces `aidlc/stage-credits-rates.json`. [Q1]
- **FR2.2** The file shall be JSON with `format_version: 1` and, per intent name, per stage name, a positive number `multiplier`. Each entry may also carry `basis`: the list of artifact sources the multiplier was read from (FR4). The tool does not use `basis` in any calculation. [Q1] [assumption]
  - Example: `{"format_version":1,"intents":{"261205-content-adjusted-hours":{"code-generation":{"multiplier":1.4}}}}`
- **FR2.3** A stage with no entry in the file shall keep its rate-table figure (multiplier 1). Stages with no readable artifact, such as `workspace-scaffold` and `state-init`, therefore keep their rate-table figure. [desc]
- **FR2.4** Applying a multiplier means: adjusted manual hours = rate-table manual hours × clamped multiplier. Saved hours based on the adjusted figure = adjusted manual hours − actual hours. [desc] [Q2]
- **FR2.5** A file that is not valid JSON, has an unknown `format_version`, or holds an entry that is not a positive finite number shall stop the run with exit code 1 and a message naming the file, intent and stage. This matches how a bad rates file is handled today. [assumption]
  - Given an entry `"multiplier": "high"`, when `report` runs, then it exits 1 and names that intent and stage.
- **FR2.6** An entry for an intent or stage that has no window in the audit shall be ignored, with one warning line on stderr naming it. [assumption]

### FR3. Clamping and switching off

- **FR3.1** Every multiplier shall be clamped to the range 0.25 to 4.0 before it is applied. [Q2]
  - Boundary values: 0.25 and 4.0 apply unchanged; 0.1 applies as 0.25; 5 applies as 4.0.
- **FR3.2** When a multiplier was clamped, the report shall mark that stage row (for example `*`) and print one footnote line saying the value was limited to the 0.25 to 4.0 range. [assumption]
- **FR3.3** `--no-llm-adjust` shall switch the adjustment off for `report`, `export` and `combine`: the adjustments file is not read and every adjusted figure equals the rate-table figure. It is accepted in the same positions as `--rates-file` and is listed in the usage text. [desc]
  - Given an invalid adjustments file, when `report --no-llm-adjust` runs, then it succeeds and does not mention the file.

### FR4. Artifact sources per stage

- **FR4.1** The tool shall provide a read-only action, `aidlc-stage-credits artifacts [--intent <name>]...`, that lists for each stage window the artifact sources an adjustment step should read. It defaults to the active intent. [Q1] [Q3] [assumption]
- **FR4.2** For every stage, the sources shall be (a) the files in the stage's own folder in the intent record, `<intent>/<phase>/<stage>/`, and (b) the git commits whose commit time falls inside the stage's window (half-open, `start <= t < end`, as for credits), given as commit hashes. [Q3]
- **FR4.3** A stage with neither files nor commits shall be listed as having no readable artifact. When the project is not a git repository, or git is not available, part (b) shall be empty with one warning line. The action shall still succeed. [desc] [assumption]
- **FR4.4** The action shall only read, never write. Its output may contain paths and commit hashes because it stays on the person's screen. Nothing from it goes into an export (NFR1). [assumption]
- **FR4.5** `SKILL.md` shall tell Kiro how to produce the adjustments file. Kiro runs `artifacts`, reads each listed source (the stage folder's files and `git show` of each commit), judges a multiplier per stage anchored to the rate-table figure, and writes the file. It does this only when the person asks, and never changes an existing entry without asking. [Q1] [assumption]

### FR5. Report shows both figures

- **FR5.1** The `report` table shall keep its current columns and add two: `adj manual h` and `adj saved h`, per stage row, per intent subtotal and in the total. [desc] [Q4]
- **FR5.2** The hours headline shall keep its current figure (based on the rate table) and add the adjusted total hours saved on the same line or the next one. [assumption]
- **FR5.3** `export` stdout, which shows the active intent's table, shall show the same two extra columns. [Q4]

### FR6. Export v4 and combine

- **FR6.1** `export` shall write `format_version: 4`. Each stage carries everything v3 carries, plus the clamped `multiplier` applied to it (1 when no adjustment applied). JSON and CSV both carry it; CSV gets a `multiplier` column. [Q4]
- **FR6.2** `combine` shall read v1, v2, v3 and v4 exports. For v4 exports it shall compute adjusted manual hours as the rate-table hours (recomputed from the rates in effect, as today) × the exported multiplier, and show `adj manual h` and `adj saved h` beside the current hours figures. v1 to v3 exports count with multiplier 1. [Q4]
- **FR6.3** `combine --no-llm-adjust` shall ignore exported multipliers and show adjusted figures equal to the rate-table figures. [desc]
- **FR6.4** An export with `format_version` above 4, or a v4 stage whose multiplier is not a number from 0.25 to 4.0, shall be skipped with a warning, and `combine` shall exit 2, as for other unusable files today. [assumption]

### FR7. Keeping both figures for later calibration

- **FR7.1** Every output that shows hours (report, export stdout, export file, combine) shall carry the rate-table figure and the adjusted figure side by side for every stage, from the first version. This lets the adjustment be calibrated later against real data. [desc]

## Non-Functional Requirements

- **NFR1. Hours only in exports.** An export v4 file shall hold no person-identifying data beyond `person`, and no credits beyond what v3 already holds. It shall hold no prompts, file paths, commit hashes, `basis` lists or artifact text. The only new field is a number per stage (`multiplier`). Checked by a test that builds a v4 export from an adjustments file containing `basis` paths and asserts none of them appear in the JSON or CSV output. [desc]
- **NFR2. No new dependency.** `package.json` shall still list no `dependencies` and no `devDependencies`. The tool shall make no network calls. The LLM step lives outside the tool (FR4.5). Checked by inspecting `package.json` and by searching `src/` and `bin/` for `fetch(` and `http`, which must return nothing. [desc] [Q1]
- **NFR3. Backward compatibility.** With no adjustments file, all existing tests that check current columns and figures shall pass after only adding the new columns to their expected lines. `combine` shall still read v1 to v3 files. Checked by the existing suite plus one test per older export version. [desc]
- **NFR4. Offline, deterministic tests.** Every new test shall run without network access, git remote or LLM, using temp folders and a temp git repository where commits are needed. The same inputs shall always give the same output. [assumption]
- **NFR5. Read-only.** Apart from the file `export` writes, the tool shall still write nothing. `artifacts` and reading the adjustments file are read-only; the adjustments file is written by Kiro, not by the tool. [desc]

## Constraints

- Plain Node 22 ES modules, no dependencies, synchronous code (the tool stays synchronous because it reads a file, not an API). [desc]
- Rate-table logic (`rates.mjs`, `complexity.mjs`) shall not change. [desc]
- Git is read by running the `git` command with fixed arguments (no shell string built from user input), because Node has no built-in git reader. [assumption]
- Exports stay hours-only (the original NFR5 of the tool, here NFR1). [desc]

## Assumptions

- `basis` in the adjustments file is free-form and stays local; it is for the person to audit why a multiplier was chosen. [assumption]
- The `artifacts` action is the simplest way to give the LLM step the same sources the tool counts, without the tool itself calling an LLM. [assumption]
- A clamped multiplier is flagged so the person knows the LLM reading was overruled. [assumption]
- Error and warning behaviour follows the tool's existing patterns (bad rates file stops the run; unusable export is skipped in `combine` with exit 2). [assumption]
- Q4 answer C supersedes the request's "out of scope: changing the combine/export v3 format". The export moves to v4 and `combine` changes. Retroactive recalculation of past exports remains out of scope. [Q4] [desc]

## Out of Scope

- The tool calling an LLM or any network service itself. [Q1]
- Absolute hour overrides; only multipliers are supported. [Q2]
- Retroactively recalculating or rewriting past export files. [desc]
- Calibrating the multipliers against ground truth (no ground truth exists yet). [desc]
- Reporting changes beyond the extra columns, headline addition and clamp footnote. [desc]

## Open Questions

- None blocking. Code generation will settle the exact column widths and the headline wording, within the existing table style.

## Sources

- [desc] Initial description: the person's request recorded in `project-description.json`.
- [Q1] to [Q4]: answers in `requirements-analysis-questions.md` (Q1 A, Q2 B, Q3 C, Q4 C).
- [assumption]: my inference, listed under Assumptions.
- Code facts come from `aidlc/spaces/default/codekb/aidlc-credit-counter/` (architecture.md, business-overview.md, code-structure.md).

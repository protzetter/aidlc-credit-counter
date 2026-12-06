# Requirements: `adjust` command that works out the adjusting factors itself

## Intent Analysis

Today the report can show content-adjusted hours (`adj manual h`, `adj saved h`), but the tool never works out the multipliers. A person has to ask Kiro to read the output of `aidlc-stage-credits artifacts`, judge one multiplier per stage and write `aidlc/stage-credits-adjustments.json` by hand, following `SKILL.md`. This intent moves that step into the tool: one command, `aidlc-stage-credits adjust`, gathers the evidence, asks an LLM through an assistant program already on the machine, checks the answer and writes the adjustments file. `report`, `export` and `combine` then use the file exactly as they do now.

Type: enhancement of an existing package (brownfield), in `aidlc-stage-credits/`. New: one command, one helper module that starts the assistant, a writer for the adjustments file, an optional rates-file setting. Complexity: standard.

## Functional Requirements

### FR1 The `adjust` command
- FR1.1 `aidlc-stage-credits adjust` shall work out one multiplier for each stage that has a readable artifact and write the result to the adjustments file.
- FR1.2 Without options it covers the active intent. `--intent <name>` (repeatable, as for `artifacts`) names other intents, and `--all` covers every intent in the space.
- FR1.3 It writes `aidlc/stage-credits-adjustments.json` in the project, or the file named by `--adjust-file <path>`. The file keeps the format the tool already reads (`format_version` 1, `intents`, a `multiplier` per stage, and a `basis` list of short reasons).
- FR1.4 `USAGE` shall list the command and its options. An unknown option or a missing value is refused as for the other commands.

### FR2 Evidence
- FR2.1 For each stage the evidence is what `artifacts` already gathers: the files in the stage's folders of the intent record, the project files changed, the commits and where the changes are, plus the stage's rate-table manual hours and the intent's scope and complexity level.
- FR2.2 A stage with `no readable artifact` gets no entry and is not sent. The command says how many stages it skipped for that reason.
- FR2.3 The evidence contains no file contents, only the names, counts and commit subjects that `artifacts` prints today.

### FR3 Reaching the LLM
- FR3.1 The tool shall start a command-line assistant program already on the machine (for example `kiro-cli` or `claude`). The command is given by `--assistant <command>`, else by an optional `assistant` entry in the rates file. When neither is set the command refuses and says how to set one; the tool has no default assistant.
- FR3.2 The tool shall start the program without a shell, pass the prompt on its standard input and read the reply from its standard output. It shall stop the program and report a failure when it does not answer within a time limit (the proposed default is 300 seconds; `--timeout <seconds>` replaces it).
- FR3.3 The prompt is fixed text built by the tool. It carries the evidence of FR2, the rule that 1.0 means the rate-table hours fit, above 1 larger or harder, below 1 smaller or simpler, the limits 0.25 to 4.0, and the exact reply format of FR3.4.
- FR3.4 The reply shall be a JSON object that maps intent, then stage, to a multiplier and a short `basis` list. The tool shall accept the reply when it holds that JSON (also inside a fenced block or surrounded by prose) and refuse it otherwise.
- FR3.5 A reply that is not usable (no JSON, a stage or intent that was not asked about, a missing, non-numeric or non-positive multiplier) shall change nothing: no file is written, the message names the problem, and the exit code is not 0. A multiplier outside 0.25 to 4.0 is accepted and limited, and marked, as the tool does when it reads the file.

### FR4 Consent
- FR4.1 `adjust` is the only command that starts a program or sends stage information anywhere. `report`, `export`, `combine` and `artifacts` stay as offline as today.
- FR4.2 Before it starts the assistant, `adjust` shall print what will be sent (the intents and stages, the number of files and commits, the command and its source) and shall stop without starting it unless `--yes` is given. The stop is not an error: exit code 0, no file written.
- FR4.3 With `--yes` it prints the same lines and carries on.

### FR5 Writing the file
- FR5.1 For every stage the reply covers, the tool shall replace that stage's entry in the file. Entries for other stages and other intents are kept as they are, including ones written by hand or by Kiro (answer Q3 B).
- FR5.2 The tool shall write the file in one step (a temporary file, then a rename), with the keys in a fixed order, so a failure leaves the old file whole.
- FR5.3 An existing file that is not valid (a refusal the other commands give) shall stop `adjust` before the assistant is started, and the file is left untouched.

### FR6 What it prints
- FR6.1 After a successful run it prints the file path, the number of stages adjusted, the number limited to the range, the number skipped for no artifact, and one line per stage with its old multiplier (or `none`), the new one and the first `basis` line.
- FR6.2 It then says that `report` shows the adjusted figures, as an estimate.

### FR7 Documentation and version
- FR7.1 `README.md`, `SKILL.md` and `USAGE` shall explain the command, the assistant setting, the consent step and what is sent. The hand-written procedure in `SKILL.md` ("Writing the adjustments file") shall point to `adjust` and keep the hand route only for a person who asks for it.
- FR7.2 The package version shall be raised for the new command.

## Non-Functional Requirements

- NFR1 Backward compatibility: every invocation other than `adjust` shall give the same output as the current tree for the same input, and the existing tests shall stay green, except where a test matches `USAGE` text or the package version, which change deliberately.
- NFR2 Determinism: for the same evidence and the same assistant reply the file written shall be byte-for-byte identical on every run.
- NFR3 Verifiability: each requirement FR1 to FR7 shall have at least one automated test that fails when the requirement is broken. Tests use a small program in the test folder as the assistant; no test calls a real LLM or the network.
- NFR4 Zero runtime dependencies and Node 22 or later, as today; the process is started with the built-in `node:child_process`.
- NFR5 Privacy: nothing leaves the machine except through the assistant the person named, only during `adjust`, only with `--yes`, and only the evidence of FR2.3. An export still holds no paths, requirement text or names beyond its current fields.
- NFR6 Safety: the assistant command is never passed to a shell, and the person's text is never placed in a command line; the prompt travels on standard input.

## Constraints

- No LLM client is built into the package; the assistant is an outside program (answer Q2a A).
- The adjustments file format and the 0.25 to 4.0 limits stay as they are; `report`, `export` and `combine` read the file as they do now.
- The figures remain estimates by the team and keep being labelled so.

## Assumptions

- A1 [Q2a] There is no default assistant command. Which programs read a prompt on standard input and answer on standard output, and with which arguments, differs by program, so the person names the command (with its arguments in `--assistant`, split on spaces without a shell, or as a list in the rates file).
- A2 [Q2b] The earlier rule "nothing leaves the machine" is lifted for `adjust` only. The evidence is metadata, not file contents (FR2.3); the person confirms at approval that this is enough for a good judgement.
- A3 [Q3] Replacing hand-written or Kiro-judged entries is allowed because the person runs `adjust` on purpose and confirms with `--yes`; `SKILL.md`'s rule "never overwrite an existing stage entry without asking" applies to Kiro writing the file, not to this command.
- A4 [Q4] `--all` is added beside `--intent` as the way to cover every intent.
- A5 The time limit of 300 seconds and the `--timeout` option are proposals.
- A6 The assistant's reply is JSON; this is the analyst's choice because the tool already reads JSON and has no other parser.

## Out of Scope

- Building an LLM client, an API key setting or a network call inside the package.
- Changing how `report`, `export` and `combine` use or show the multipliers, or the export format.
- Sending file contents to the assistant.
- Running `adjust` automatically from `report`, or on a schedule, or at a stage gate.
- Choosing, installing or configuring the assistant program.

## Open Questions

- None blocking. A1, A2 and A5 need the person's confirmation at approval.

## Sources

- [desc] Initial description: I want the ability to compute adjusting factors directly from the tool itself with a specific option adjust, not separately.
- [Q1] A command `adjust` that writes the adjustments file.
- [Q2] An LLM is needed to judge the multipliers.
- [Q2a] The tool runs a command-line assistant already on the machine.
- [Q2b] Dropping the offline rule for `adjust` only is acceptable.
- [Q3] The tool replaces every entry it can compute and keeps the rest.
- [Q4] The active intent by default, `--intent` to name others.
- [assumption] A1 to A6 above.

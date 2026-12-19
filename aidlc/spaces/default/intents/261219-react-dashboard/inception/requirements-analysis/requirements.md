# Requirements: React dashboard for aidlc-stage-credits

## Intent analysis

The person wants a much more attractive way to read the tool's results than the terminal text and the current bar-chart page, built with React. They want all intents of the project visible side by side, and the progress of each intent. Source: initial description `[desc]` "a much more attractive user experience based on react ... see the internet [read as "the intents", Q1: A] ... the progress for each intent".

Goal: one offline HTML file the person opens in a browser, showing every intent with a progress bar, and per-intent detail for credits and hours per stage.

## Functional requirements

- **FR1 Dashboard command.** The tool shall have a new command that writes one self-contained HTML dashboard file for the project. It shall not change the output of `report`, `export`, `combine`, `artifacts`, `adjust` or `calibrate`, nor of `report --html`. `[Q3: B]`
  - **FR1.1** The command shall take the output file name as an argument, refuse to replace an existing file without `--force`, and write through a temporary file and a rename, like `--html` does today.
  - **FR1.2** The command shall accept `--intent <name>` (repeatable) to limit the intents shown, `--rates-file <path>` and `--adjust-file <path>` and `--no-llm-adjust`, with the same meaning as for `report`.
  - **FR1.3** An error (no project, no Kiro data, bad rates file) shall stop the command with the same message and exit code as `report` and shall write no file.
- **FR2 All intents side by side.** The dashboard shall open on an overview listing every intent of the active space (or those named by `--intent`) at once, each with its name, scope, complexity level, credits, actual hours, manual hours and hours saved. `[Q1: A]`
  - **FR2.1** The overview shall show the project totals (credits, hours saved, with the "outside any stage" credits) above the intent list.
  - **FR2.2** The overview shall let the person sort the intents (by name, credits, hours saved, progress) and filter them by name.
- **FR3 Progress per intent.** The dashboard shall show a progress bar for each intent. `[Q2: B]`
  - **FR3.1** Progress shall be the number of stages completed out of the stages planned for the intent, where planned stages are those marked EXECUTE in the intent's `aidlc-state.md`, not counting the three bootstrap stages (`workspace-scaffold`, `workspace-detection`, `state-init`). A stage counts as completed when its box is `[x]`. A stage marked `[S]` counts as completed.
  - **FR3.2** Each intent shall also show its current stage (the stage whose box is `[-]`, `[?]` or `[R]`) with its state in words: in progress, awaiting approval, or revising. An intent with every planned stage done shall show "complete".
  - **FR3.3** An intent with no readable `aidlc-state.md` shall show "progress not available" in place of the bar and shall still show its credits and hours.
- **FR4 Intent detail.** Selecting an intent shall show, per stage, the stage state (done, current, planned, skipped), credits, actual hours, manual hours, saved hours, adjusted manual hours and COCOMO hours, with the same values the text `report` prints. `[Q2: B]`
  - **FR4.1** The detail shall show a timeline of the stage windows from the audit trail, in UTC.
  - **FR4.2** A stage with no rate shall be marked "no rate" and a limited multiplier shall be marked, as in the text report.
- **FR5 Meaning of the figures.** The dashboard shall include the content of the "How the hours are worked out" block (definitions of each hours column, settings in effect, inputs per intent) and link to it from the column headings.
- **FR6 Snapshot.** The dashboard shall carry the data as it was when the file was written. It shall show the snapshot time, taken from the newest time in the audit trails, so the same input gives the same file. `[Q3: B]`
- **FR7 React application and build.** The dashboard shall be a React application kept in its own folder of the repository, with its own build. The built bundle shall be committed. The command shall read the built bundle and embed it with the data in the one output file. `[Q4: A]`

## Non-functional requirements

- **NFR1 Offline.** The output file shall open offline, with no network request, no external script, font, image or stylesheet, no cookie, no local storage and no `eval`.
- **NFR2 No new dependencies for the tool.** The command-line package shall keep `dependencies` and `devDependencies` empty and run on Node 22 with the built bundle only. React and its build tools belong only to the dashboard folder. `[Q4: A]`
- **NFR3 Accessibility.** Text and bars shall meet WCAG 2.1 AA contrast. Every control shall work by keyboard. Progress and charts shall have a text equivalent (value in the label, `role="progressbar"` with `aria-valuenow`). Colours shall stay colour-blind safe and state shall never rely on colour alone.
- **NFR4 Responsive.** The layout shall be usable from 360 px to 1920 px wide.
- **NFR5 Performance.** Writing the file for 50 intents shall take less than 5 seconds more than `report` takes for the same data. The output file shall be under 1.5 MB for 50 intents. The page shall render its overview in under 1 second on a laptop.
- **NFR6 Safe embedding.** The data embedded in the page shall be written so that no intent, stage or file name can end the data block or run as script (the `<` character and the characters U+2028 and U+2029 escaped). The page shall hold no file contents, paths outside the project, prompts or session ids.
- **NFR7 Reproducible.** The same project state and the same options shall give the same bytes.
- **NFR8 Existing behaviour.** The existing test suite shall stay green. New code shall have one test per requirement above that has code behind it (Minimal test strategy), including the progress reading (FR3) and the safe embedding (NFR6).
- **NFR9 Documentation.** The README, the package README, `SKILL.md` and the estimation user manual shall describe the new command, how to rebuild the bundle and the progress rules.

## Constraints

- Plain Node ESM, no dependencies, Node 22 or newer for the command-line tool (existing rule).
- Data comes only from files on the person's machine (Kiro sessions, `aidlc/` tree, git); the command starts no program and sends nothing.
- The tool is not an official Kiro or AI-DLC product; the existing disclaimer stays visible.

## Assumptions

- `[assumption]` The command is called `dashboard` and is run as `aidlc-stage-credits dashboard <file.html>`. The name is a design choice for the Code Generation stage to confirm.
- `[assumption]` `aidlc-state.md` is the source of the planned stages, because its stage list with EXECUTE or SKIP and checkbox states is written by AI-DLC for every intent (checked in this project's current intent). Older intents may lack it (FR3.3 covers that).
- `[assumption]` The React app is built with Vite and TypeScript or plain JavaScript; Code Generation chooses, as long as FR7 and NFR2 hold.
- `[assumption]` The dashboard shows the figures of `report`, not of `combine` (team view).

## Out of scope

- A local server or live reload (Q3: option A not chosen).
- Publishing or hosting the page online, and any data fetched from the internet (Q1: options C and D not chosen).
- Editing rates, multipliers or running `adjust` and `calibrate` from the page.
- A team view built from `combine` exports.
- Changing how credits, hours, COCOMO or complexity are computed.

## Open questions

None. The wording "see the internet" was read as "see the intents" on the person's answer to Q1.

---
name: aidlc-stage-credits
description: Shows how many Kiro credits and how many Claude Code tokens each AI-DLC stage used, with an estimated cost in dollars, read from Kiro's and Claude Code's local session data, and can export your figures or combine the exports of a team. Use at each stage gate and whenever the person asks about credit, token or cost use per stage.
---

# AI-DLC stage credits

Run this from anywhere inside the project, at each stage gate and whenever the person asks how many credits, tokens or dollars a stage or the workflow used:

```
node aidlc-stage-credits/bin/aidlc-stage-credits.mjs
```

(When the package is installed, the command is `aidlc-stage-credits`.)

Show the output as is: do not reword, round or recompute it. It covers all intents of the project; to look at one or two, add `--intent <name>` (repeatable), for example `aidlc-stage-credits --intent 261128-multi-intent-credits`. If the command exits with an error message, show that message and stop. A warning about an intent without an audit file, or about skipped Claude Code files or lines, is part of the output: show it. The report only reads files and changes nothing.

Claude Code (since 1.16.0): the same report also reads Claude Code's own session files for the project (`~/.claude/projects/...`, offline, read-only) and shows `Claude Code tokens`, `Claude Code dollars (est.)` and `total dollars (est.)` beside the Kiro credits, with a line `Estimated cost: ...` under the hours headline. A tool with no data for the project has no column and is not named. `n/a` means that tool has no record in that stage (it is not 0); `partial` with counts means some records have no price or a missing count; `no price` means no record of that figure has a price. Dollars are estimates from a built-in price table with an as-of date; the explanation block shows the table in effect. Never add or change a `prices` entry in the rates file unless the person asks, and tell the person that the built-in prices are the AWS Bedrock list (global inference profile rates) on their as-of date and that other rates need a `prices` entry. Exports are version 6 and carry the Claude Code figures; `combine` adds them. The Claude Code usage of the project is also kept in `aidlc/stage-credits-claude-history.json` (counts only) so it survives when Claude Code removes its old session files; tell the person when a run says it saved or recovered records, and add `--no-history` only when they ask. The dashboard shows both tools and, under each Claude Code stage, its models.

Two more actions, only when the person asks for them:

- `aidlc-stage-credits export <file.json|file.csv> [--person <name>] [--force] [--rates-file <path>]` prints the same report and writes one export file with the person's figures. Never add `--force` unless the person says to replace an existing file.
- `aidlc-stage-credits combine <file>... [--rates-file <path>] [--html <file>] [--force]` reads export files from several people and prints a team report per intent. Exit code 2 means some files were skipped: show the warnings.
- `report` and `combine` also take `--html <file>`: they print the same text and also write one self-contained HTML page with graphs (inline SVG bar charts of credits, hours and hours saved, credits per stage, and for `report` a UTC timeline of the stage windows) and a small summary table instead of the full stage table; legend buttons hide or show a series and rescale the axis. The page has one small inline script, no outside resource and no date of its own; the tool uploads nothing, the person can attach the file to a release or put it on a web page. An existing file is replaced only with `--force`; never add `--force` unless the person says to replace the file. When the person wants every stage figure in a table, show the text report.
- `aidlc-stage-credits init [--rates-file <path>] [--hourly-rate <n>] [--currency <code>] [--force]` (since 1.16.0) writes a rates file with the built-in hours table, the complexity limits and the money entry for the person to edit; it keeps an existing file unless `--force`. Never add `--force` unless the person says to replace the file.
- `aidlc-stage-credits dashboard <file.html> [--intent <name>]... [--rates-file <path>] [--adjust-file <path>] [--no-llm-adjust] [--force]` (since 1.12.0) writes one self-contained HTML dashboard with a card per intent, a progress bar per intent (done stages divided by planned stages, read from each intent's `aidlc-state.md`) and a detail view per intent; it prints `Dashboard written to <file>: <n> intents.` and loads nothing from the network. Its figures are the ones `report` shows; since 1.15.0 it also shows the project description from `PRODUCT.md` and, from the `money` entry of the rates file, the value of the saved hours and the Kiro credit cost, and `actual hours` leave out the time spent waiting for the person. Never add `--force` unless the person says to replace the file. If it says the app is not built, give the person the two build commands it names; do not run them unless asked.
- Since 1.10.0 the text of `report` and `combine`, and their pages, end with a block "How the hours are worked out". Since 1.14.0 it has five parts and every figure says "hours" in words (`manual hours`, `adjusted manual hours`, `COCOMO hours`, `lines per hour`): what each figure means (definition, formula, worked example from the person's own data), the settings in effect, the hours table in effect for each scope in the run, how to change the hours table (`aidlc/stage-credits-rates.json` or `--rates-file`; never edit it unless the person asks) and the inputs per intent (see the package README). It is part of the output: show it as is, with the rest, and do not summarise it away. `export` does not print it.
- The report starts with a headline line: the estimated hours saved. Hours saved is the manual hours estimate of each stage (from a rates file or the built-in defaults, per intent scope) minus the actual elapsed hours of the stage; it is an estimate and may be negative. Show the headline as is. `report`, `export` and `combine` accept `--rates-file <path>`, which replaces the project's `aidlc/stage-credits-rates.json` and the built-in defaults completely. Never create or change a rates file unless the person asks.
- The tool measures each intent's complexity itself: points = distinct stages with a window (not the bootstrap stages `workspace-scaffold`, `workspace-detection`, `state-init`) + the requirement IDs in the intent's `inception/requirements-analysis/traceability.json`; `small` up to 20 points, `medium` 21 to 45, `large` 46 or more. The report shows the level beside the intent name and uses that level's manual hours. An intent without that file (or with no IDs) shows `no complexity` and uses the unscaled medium hours; the headline says how many. Built-in `small` and `large` hours are half and double of the scope's medium hours. A rates file may add per-scope `levels` (`small`, `large`, each with `default` and `stages`) and a top-level `complexity` object (`small_max`, `medium_max`) to replace the limits. Never set a complexity by hand. Exports are format v6 and carry the level (empty for no complexity), a multiplier per stage, `cocomo_hours` and the Claude Code figures; `combine` uses them, and v1 and v2 exports count as `no complexity`.
- Content-adjusted hours: beside the rate-table hours, the report, `export` and `combine` show `adjusted manual hours` and `adjusted saved hours`, which are the rate-table manual hours of each stage times a multiplier from the adjustments file `aidlc/stage-credits-adjustments.json` (or `--adjust-file <path>`, on `report` and `export`). A stage with no entry has multiplier 1. Multipliers are limited to 0.25 to 4.0; a limited row shows a `*`. `--no-llm-adjust` (on `report`, `export` and `combine`) ignores the file and uses 1 everywhere. Show the output as is. Never create or change the adjustments file unless the person asks; `aidlc-stage-credits adjust` (below) is the way to make it.
- The report also has a `COCOMO hours` column beside `adjusted manual hours`: an independent COCOMO II.2000 estimate computed once per intent on the intent's total lines of the stages that have lines (lines added in the files Kiro wrote during the stages; not `aidlc/`, `.kiro/` or `.git/`; tests and docs count) and split to the stages by share of lines, so the shares add up to the intent figure and a running intent's shares move. The intent figure is larger than the sum of separate per-stage runs because B is above 1. A stage with no counted lines shows `n/a`; the figure is on the subtotal and TOTAL rows and covers the stages that wrote lines (no separate count line is printed). It is a comparison figure only: it does not change the headline or any saved-hours figure. The rates file may carry an optional `cocomo` block (`a`, `hours_per_person_month`, `scale`, `multipliers` by rating name); `export` stores the figure per stage as `cocomo_hours` (format v5 and later) and `combine` shows it from the stored values, never recomputed. Show the output as is, and never create or change the `cocomo` block unless the person asks. The package `README.md` lists the value tables.
- Calibration (since 1.11.0): the `cocomo` block may also hold `factor`, `factors` (per scope) and `lines` (`gross` or `net`). `factor` and `factors` multiply `COCOMO hours`; `net` counts each file once per intent. `aidlc-stage-credits calibrate [--rates-file <path>]` works out one factor per scope (sum of `manual hours` divided by sum of uncalibrated `COCOMO hours`) and prints a table with lines per hour; a scope resting on one or two intents has an unreliable factor, and calibrating makes `COCOMO hours` agree with `manual hours` on average per scope. Without `--yes` it writes nothing: show its output as is. Never run `calibrate --yes` unless the person asks for it: it writes `cocomo.factors` into the rates file (created when absent). Never create or change `factor`, `factors` or `lines` by hand unless the person asks.
- `aidlc-stage-credits artifacts [--intent <name>]...` is read-only: for each stage of the active intent (or the named ones) it lists, or prints `no readable artifact`:
  - `files`: the files in the stage's folders of the intent record;
  - `changed files`: the project files Kiro wrote while the stage ran (delegated agents included), with the number of writes and the lines added and removed. These come from Kiro's own session records, so they are there whether or not the work was ever committed, and each stage's count covers only its own writes;
  - `commits`: git commits made while the stage ran;
  - `changes committed later`: for changed files committed after the stage, the first later commit that holds each one;
  - `not committed`: changed files no commit holds yet.

## Adjusting the manual hours: use `adjust`

When the person asks to judge or adjust the manual hours from the content of the stages, run the tool's own command instead of writing the file yourself:

```
aidlc-stage-credits adjust [--intent <name>]... [--all] [--assistant <command>] [--timeout <seconds>] [--yes] [--adjust-file <path>] [--rates-file <path>]
```

- It gathers the same evidence as `artifacts` (file names, counts, commit hashes, changed file names; no file contents) with each stage's rate-table hours, asks a command-line assistant for one multiplier per stage, checks the reply and writes `aidlc/stage-credits-adjustments.json`. Entries for the stages it covers are replaced; all other entries and intents are kept.
- The assistant is `--assistant <command>` (split on spaces, no shell) or an `assistant` entry in the rates file (text, or a list for a path with spaces). There is no default: with none set the command refuses and says how to set one. Ask the person which assistant to use; never pick one yourself.
- It is the only command that starts a program or sends stage information anywhere, so it asks first: without `--yes` it prints what would be sent and stops (exit 0, nothing started, nothing written). Show that output as is, and add `--yes` only when the person agrees to the send.
- Default is the active intent; `--intent <name>` (repeatable) or `--all` choose others. `--timeout <seconds>` (default 300) stops a silent assistant. A bad reply or an invalid existing adjustments file stops it with a message and writes nothing: show the message.
- After it succeeds, run `aidlc-stage-credits` and show the output as is.

## Writing the adjustments file by hand (only when the person asks for the hand route)

Use `adjust` above. Do this by hand only when the person asks you to judge the stages yourself instead of running `adjust`. Never on your own, and never at a stage gate unprompted.

1. Run `aidlc-stage-credits artifacts` (add `--intent <name>` for another intent). It lists, per stage, the record files, the changed project files and where their changes are.
2. For each stage, read what it lists:
   - each file under `files` (the paths are relative to the printed `Folder:`);
   - each commit under `commits`: `git show <hash>`;
   - each file under `changes committed later`: `git show <hash> -- <file>`. That commit may also hold work of other stages or intents committed with it, so use the stage's own `+added -removed` line counts for the size, and the diff only to see what kind of change it was;
   - each file under `not committed`: `git diff HEAD -- <file>` for a file git already tracks, else read the file.
   A stage with `no readable artifact` gets no entry.
3. Judge one multiplier per stage, anchored to the rate-table figure: 1.0 means the rate-table hours fit the content, above 1 means the work was larger or harder than the rate table assumes, below 1 means smaller or simpler. Stay within 0.25 to 4.0; the tool limits anything outside and marks it.
4. Write `aidlc/stage-credits-adjustments.json`:

```
{
  "format_version": 1,
  "intents": {
    "<intent-name>": {
      "<stage>": { "multiplier": 1.5, "basis": ["construction/code-generation/code-generation-plan.md"] }
    }
  }
}
```

   `basis` is optional: a list of the files or commit hashes you judged from. It stays in this file and is never exported.
5. If the file already has an entry for a stage, do not change it without asking the person first.
6. Run `aidlc-stage-credits` and show the output as is.

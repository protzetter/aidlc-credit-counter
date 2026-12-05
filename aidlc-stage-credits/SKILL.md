---
name: aidlc-stage-credits
description: Shows how many Kiro credits each AI-DLC stage used, read from Kiro's local session data, and can export your figures or combine the exports of a team. Use at each stage gate and whenever the person asks about credit use per stage.
---

# AI-DLC stage credits

Run this from anywhere inside the project, at each stage gate and whenever the person asks how many credits a stage or the workflow used:

```
node aidlc-stage-credits/bin/aidlc-stage-credits.mjs
```

(When the package is installed, the command is `aidlc-stage-credits`.)

Show the output as is: do not reword, round or recompute it. It covers all intents of the project; to look at one or two, add `--intent <name>` (repeatable), for example `aidlc-stage-credits --intent 261128-multi-intent-credits`. If the command exits with an error message, show that message and stop. A warning about an intent without an audit file is part of the output: show it. The report only reads files and changes nothing.

Two more actions, only when the person asks for them:

- `aidlc-stage-credits export <file.json|file.csv> [--person <name>] [--force] [--rates-file <path>]` prints the same report and writes one export file with the person's figures. Never add `--force` unless the person says to replace an existing file.
- `aidlc-stage-credits combine <file>... [--rates-file <path>]` reads export files from several people and prints a team report per intent. Exit code 2 means some files were skipped: show the warnings.
- The report starts with a headline line: the estimated hours saved. Hours saved is the manual hours estimate of each stage (from a rates file or the built-in defaults, per intent scope) minus the actual elapsed hours of the stage; it is an estimate and may be negative. Show the headline as is. `report`, `export` and `combine` accept `--rates-file <path>`, which replaces the project's `aidlc/stage-credits-rates.json` and the built-in defaults completely. Never create or change a rates file unless the person asks.
- The tool measures each intent's complexity itself: points = distinct stages with a window (not the bootstrap stages `workspace-scaffold`, `workspace-detection`, `state-init`) + the requirement IDs in the intent's `inception/requirements-analysis/traceability.json`; `small` up to 20 points, `medium` 21 to 45, `large` 46 or more. The report shows the level beside the intent name and uses that level's manual hours. An intent without that file (or with no IDs) shows `no complexity` and uses the unscaled medium hours; the headline says how many. Built-in `small` and `large` hours are half and double of the scope's medium hours. A rates file may add per-scope `levels` (`small`, `large`, each with `default` and `stages`) and a top-level `complexity` object (`small_max`, `medium_max`) to replace the limits. Never set a complexity by hand. Exports are format v4 and carry the level (empty for no complexity) and a multiplier per stage; `combine` uses them, and v1 and v2 exports count as `no complexity`.
- Content-adjusted hours: beside the rate-table hours, the report, `export` and `combine` show `adj manual h` and `adj saved h`, which are the rate-table manual hours of each stage times a multiplier from the adjustments file `aidlc/stage-credits-adjustments.json` (or `--adjust-file <path>`, on `report` and `export`). A stage with no entry has multiplier 1. Multipliers are limited to 0.25 to 4.0; a limited row shows a `*`. `--no-llm-adjust` (on `report`, `export` and `combine`) ignores the file and uses 1 everywhere. Show the output as is. Never create or change the adjustments file unless the person asks.
- `aidlc-stage-credits artifacts [--intent <name>]...` is read-only: for each stage of the active intent (or the named ones) it lists the files in the stage's folders and the git commits made while the stage was running, or `no readable artifact`.

## Writing the adjustments file (only when the person asks for it)

Do this only when the person asks you to judge or adjust the manual hours from the content of the stages. Never on your own, and never at a stage gate unprompted.

1. Run `aidlc-stage-credits artifacts` (add `--intent <name>` for another intent). It lists, per stage, the files and the commits.
2. For each stage, read each listed file (the paths are relative to the printed `Folder:`) and, for each commit, run `git show <hash>`. A stage with `no readable artifact` gets no entry.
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

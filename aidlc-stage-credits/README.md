# aidlc-stage-credits

Reports Kiro credits used per AI-DLC stage. Plain Node JavaScript (version 22 or newer), no dependencies. It only reads files; the one exception is the file you ask `export` to write.

## Install

The package is private (not published). Use it from this folder or the repository:

```
npm install -g ./aidlc-stage-credits    # installs the command: aidlc-stage-credits
```

or run it without installing: `node aidlc-stage-credits/bin/aidlc-stage-credits.mjs`.

## Commands

```
aidlc-stage-credits [report] [--intent <name>]... [--rates-file <path>] [--adjust-file <path>] [--no-llm-adjust]
aidlc-stage-credits export <file.json|file.csv> [--person <name>] [--force] [--rates-file <path>] [--adjust-file <path>] [--no-llm-adjust]
aidlc-stage-credits combine <file>... [--rates-file <path>] [--no-llm-adjust]
aidlc-stage-credits artifacts [--intent <name>]...
```

- `report` (the default): prints one combined table (intent, stage, credits) for all intents of the active space: each intent's name once, its stages below it, a `subtotal` line per intent, then one `outside any stage` line and the TOTAL (the subtotals plus `outside any stage` add up to the TOTAL). `--intent <name>` (or `--intent=<name>`, repeatable) narrows it to the named intent folders; an unknown name stops with the list of intents that exist. An intent with no audit file is left out with a warning on stderr. No active intent is needed. Writes nothing.
- `export <file>`: prints the same table and writes one file with your figures. The format follows the file ending (`.json` or `.csv`). `--person` is the name shown in a team report (default: your computer's user name). An existing file is not replaced unless you give `--force`. Credits are written at full precision.
- `combine <file>...`: reads export files from several people and prints one section per intent with credits per stage per person and a team total. For each person and intent only the newest export counts; older ones are listed as ignored. A file that cannot be used is skipped with a warning. Writes nothing.

Run it from any folder inside the project: the project root is the nearest folder, going up, that holds an `aidlc` folder.

Exit codes: `0` ok; `1` an error stopped the run (missing data, unknown action, bad file name, no files given); `2` combine finished but skipped at least one file.

## Hours saved (estimate)

The first line of `report` and `export` is the headline: estimated hours saved. For each stage, hours saved = manual hours (an estimate of what the stage costs a person by hand) minus the actual elapsed hours of the stage (its audit stage windows, wall clock; a window still open ends at the audit's last time). It is summed per intent and in total, may be negative, and is an estimate. `report` adds the columns `manual h`, `actual h` and `saved h`; a stage without any rate shows `no rate` (counted as 0) and the headline says so.

Manual hours come from the intent's scope (the `scope` field in `intents.json`; missing means `default`):

- Built-in defaults for the scopes `poc`, `refactor`, `express` and `default`, with an hours value for each of the 33 stages (the three bootstrap stages are 0).
- `aidlc/stage-credits-rates.json` in the project, when it exists, replaces the built-ins. `--rates-file <path>` replaces the project file and the built-ins completely. Layout (hours only, numbers of zero or more):

```
{ "express": { "default": 3, "stages": { "code-generation": 12 } } }
```

- For a stage the hours are: the scope's stage value, else the scope's `default`, else the `default` scope's stage value, else its `default`, else 0 marked `no rate`. A file that is missing, not valid JSON or misshapen is refused with a message naming the file, scope and stage.
- `combine` works out manual hours itself from the rates in effect and the scope and complexity level stored in each v3 or v4 export, and adds an hours block (headline, then scope, complexity, manual, actual, saved, adj manual and adj saved per person and intent). A v2 export, or a v3 one with an empty level, has no complexity: it uses the medium figures and shows `no complexity`; the headline counts them. A v1 export has no scope or hours: its hours are blank, it is left out of the hours figures, and the report says how many files were left out.

### Content-adjusted hours

The rate-table hours stay as they are. Beside them the tool shows `adj manual h` (manual hours times a multiplier) and `adj saved h` (adj manual minus actual), per stage, per intent subtotal and in total, and the headline ends with `Adjusted: <h> h saved (manual <h> h).` A stage with no entry has multiplier 1, so both figures match.

The multipliers come from `aidlc/stage-credits-adjustments.json`, or the file named by `--adjust-file <path>` (`report` and `export`). Layout (`format_version` must be 1; `basis` is optional, is read and dropped, and is never exported):

```
{
  "format_version": 1,
  "intents": {
    "261205-content-adjusted-hours": {
      "code-generation": { "multiplier": 1.5, "basis": ["construction/code-generation/code-generation-plan.md"] }
    }
  }
}
```

A multiplier must be a positive number. It is limited to 0.25 to 4.0: a limited row shows `*` after its adjusted manual hours and a footnote explains it. An invalid file stops the run with a message naming the file, intent and stage. An entry for an intent or stage that is not in the run is ignored with a warning on stderr. `--no-llm-adjust` does not read the file and uses multiplier 1 everywhere (also in `combine`). The tool itself never judges content: Kiro writes the file when the person asks (see `SKILL.md`), using `artifacts`, which lists for each stage of the active intent (or the named ones) the files in the stage's folders and the git commits made while the stage ran. `artifacts` only reads; a folder without git gives a warning, and a stage with nothing prints `no readable artifact`.

### Complexity

The tool measures the complexity of each intent itself; nothing sets it by hand. Points = the number of distinct stages with a window in the intent's audit (not counting the bootstrap stages `workspace-scaffold`, `workspace-detection` and `state-init`) + the number of requirement IDs in the `ids` list of `aidlc/spaces/<space>/intents/<intent>/inception/requirements-analysis/traceability.json`. The level follows from the points: `small` up to 20, `medium` 21 to 45, `large` 46 or more. An intent without that file, or with an unreadable one or one with no IDs, has **no complexity**: it gets no level, its manual hours are the unscaled `medium` figures (the same as in 1.3.0), `report` shows `no complexity` beside its name, and the headline says how many intents had none.

`report` shows the level beside the intent name (`intent-name (large)`) and uses that level's hours for manual hours, hours saved and the subtotals.

Hours per level: a scope's own `default` and `stages` are its `medium` level. Built-in `small` and `large` tables exist for `poc`, `refactor`, `express` and `default`: half and double of the scope's medium hours for every stage (0 stays 0). In a rates file a scope may add `levels` with `small` and/or `large` (each with `default` and `stages`; `medium` is not allowed there), and the file may carry a top-level `complexity` object to replace the limits (`small_max` lower than `medium_max`, numbers of zero or more):

```
{
  "express": {
    "default": 3,
    "stages": { "code-generation": 12 },
    "levels": { "large": { "default": 6, "stages": { "code-generation": 30 } } }
  },
  "complexity": { "small_max": 15, "medium_max": 40 }
}
```

For a stage, scope and level the hours are: the level's stage value, else the level's `default`, else the medium chain above. A level missing from a file falls back to the medium chain; `--rates-file` replaces the limits too. An unknown level name, a negative value or limits out of order are refused with a message naming the file, scope, level and stage.

## What it reads

- `~/.kiro/sessions/<workspace-id>/<session-id>/session.json` (to pick sessions whose `workspacePaths` equal the project root) and `messages.jsonl` (`usage_summary` records: timestamp plus `promptTurnSummaries[].usage` where unit is `credit`).
- `aidlc/stage-credits-rates.json` (optional) and the file named by `--rates-file`.
- `aidlc/stage-credits-adjustments.json` (optional) and the file named by `--adjust-file`; `artifacts` also lists the files under the intent's stage folders and runs `git log` (read-only).
- `aidlc/active-space` (default space: `default`), `aidlc/spaces/<space>/intents/intents.json` (the `dirName` of each intent; without it, the intent folders, skipping names that start with a dot) and `aidlc/spaces/<space>/intents/active-intent` (only `export` uses it).
- The audit files of each intent under `aidlc/spaces/<space>/intents/<intent>/audit/*.md` (`STAGE_STARTED` / `STAGE_COMPLETED` rows).

Each credit record goes to the stage window that contains its timestamp, across all selected intents (the latest-starting window wins on overlap). Credits outside every window appear once on the "outside any stage" line. In the report, a stage still open at the end of an intent's audit ends at that audit's last time.

## Export format

Format version 4. JSON: `format_version`, `tool_version`, `person`, `intent`, `scope`, `complexity` (`small`, `medium`, `large`, or empty for no complexity), `exported_at`, `stages` (each with `stage`, `credits`, `elapsed_hours` and `multiplier`, 0.25 to 4.0) and `outside`. CSV: the columns `format_version,tool_version,person,intent,scope,complexity,exported_at,kind,stage,credits,elapsed_hours,multiplier`, one row per stage (`kind` is `stage`) and one last row with `kind` `outside` (empty multiplier). Manual hours are not stored; `combine` multiplies its own rate-table hours by each stage's multiplier. Version 1 (no scope, no hours), version 2 (no complexity) and version 3 (no multiplier, read as 1) files are still read; a version above 4 is refused. An export holds nothing else: no paths, commit hashes, basis text, session ids, project names or prompts.

## Tests

From the project root: `node --test "aidlc-stage-credits/test/*.test.mjs"`. From this folder: `npm test`.

`test/figures.test.mjs` is the figure check: anonymized records and stage windows under `test/fixtures/real-sample/` against `expected.json`. While `confirmed_by_hand` in `expected.json` is `false`, the expected figures come from this tool's own output and have not been compared with Kiro's usage page; compare them by hand and set it to `true`.

CI (`.github/workflows/test.yml`) runs the tests on Node 22 on every push and pull request.

To share the tool, copy the `aidlc-stage-credits/` folder into another project (`SKILL.md` is at its root).

## Known limits

- Credits between stages, or in a stage resumed later, show on the "outside a stage" line.
- A stage with several starts (re-entry) is summed over all its windows; a stage never completed runs to now.
- Stages that start and finish at the same second (bootstrap stages) get no credits.
- Person names are compared exactly: "Ana" and "ana" are two people.
- The figure check has not yet been confirmed against Kiro's own usage page (see Tests).

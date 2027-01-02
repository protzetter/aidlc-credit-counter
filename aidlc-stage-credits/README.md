# aidlc-stage-credits

Reports Kiro credits and Claude Code usage (tokens and an estimated cost in dollars) per AI-DLC stage. Plain Node JavaScript (version 22 or newer), no dependencies. It only reads files; the exceptions are the file you ask `export` to write, for `adjust` the adjustments file and the assistant program you name, and the project's Claude Code history file (`aidlc/stage-credits-claude-history.json`, see "Claude Code usage" below; `--no-history` leaves it out).

## Install

See the [repository README](../README.md#install) for install, update and the Kiro skill. Quick form, from the repository root: `node aidlc-stage-credits/bin/aidlc-stage-credits.mjs`, or `npm install -g ./aidlc-stage-credits` for the `aidlc-stage-credits` command. The package is private (not published).

## Commands

```
aidlc-stage-credits [report] [--intent <name>]... [--rates-file <path>] [--adjust-file <path>] [--no-llm-adjust] [--html <file>] [--force]
aidlc-stage-credits export <file.json|file.csv> [--person <name>] [--force] [--rates-file <path>] [--adjust-file <path>] [--no-llm-adjust]
aidlc-stage-credits combine <file>... [--rates-file <path>] [--no-llm-adjust] [--html <file>] [--force]
aidlc-stage-credits dashboard <file.html> [--intent <name>]... [--rates-file <path>] [--adjust-file <path>] [--no-llm-adjust] [--force]
aidlc-stage-credits artifacts [--intent <name>]...
aidlc-stage-credits adjust [--intent <name>]... [--all] [--assistant <command>] [--timeout <seconds>] [--yes] [--rates-file <path>] [--adjust-file <path>]
aidlc-stage-credits calibrate [--rates-file <path>] [--yes]
```

- `report` (the default): prints one combined table (intent, stage, usage columns, hours columns) for all intents of the active space: each intent's name once, its stages below it, a `subtotal` line per intent, then one `outside any stage` line and the TOTAL (the subtotals plus `outside any stage` add up to the TOTAL). The usage columns are `Kiro credits` when Kiro has data for the project, `Claude Code tokens` and `Claude Code dollars (est.)` when Claude Code has, and `total dollars (est.)` always (see "Claude Code usage" below). The Claude Code tokens leave out the cache reads (context that Claude Code re-reads from the prompt cache on every turn, usually most of all tokens); the cache reads are named on the counts line, in the dashboard detail view and in the exports (`claude_cache_read_tokens`), and the dollars include them. `--intent <name>` (or `--intent=<name>`, repeatable) narrows it to the named intent folders; an unknown name stops with the list of intents that exist. An intent with no audit file is left out with a warning on stderr. No active intent is needed. Writes nothing except the Claude Code history file (below), which `--no-history` leaves out.
- `export <file>`: prints the same table and writes one file with your figures. The format follows the file ending (`.json` or `.csv`). `--person` is the name shown in a team report (default: your computer's user name). An existing file is not replaced unless you give `--force`. Credits are written at full precision.
- `combine <file>...`: reads export files from several people and prints one section per intent with credits per stage per person and a team total (with Claude Code tokens and dollars when an export carries them). For each person and intent only the newest export counts; older ones are listed as ignored. A file that cannot be used is skipped with a warning. Writes nothing.

### Claude Code usage (since 1.16.0)

Claude Code keeps one JSON-lines file per session under `~/.claude/projects/<project folder>/`. The tool reads those files, offline and read-only, as a stream (a folder of 100 MB is read in about a second or two; the target is 10 seconds or less), and adds Claude Code beside Kiro in `report`, `dashboard`, `export`, `combine` and (for COCOMO lines) `calibrate`.

- **Which sessions belong to the project.** Subfolders whose name starts with the project root written the way Claude Code names its folders (every character that is not a letter or digit becomes a dash), all `.jsonl` files in them to a depth of 3 folders (subagent files sit deeper). Each record is then judged by its own working folder: it counts when that folder is the project root or inside it (as written, trailing slashes removed, case-sensitive, no symlink resolution).
- **What counts.** An assistant record with a `usage` block: input, output, cache read and cache creation tokens (cache creation split into 5 minutes and 1 hour when the record gives it, otherwise the single total counts as 5 minutes). Claude Code writes a message several times while it streams: per session id and message id the line with the highest output count counts, once. A record whose known counts are all 0 (such as the `<synthetic>` lines) is ignored. A token count that is missing or not a whole number is unknown, not 0: the record still counts, the figure is labelled `partial` and the number of such records is shown. A line that is not valid JSON is skipped and counted; an unfinished last line is ignored; an unreadable file is skipped; the run prints one warning on stderr with the counts and the first unreadable file, never line content.
- **Both tools, same windows.** Kiro and Claude Code records go to the stage window that contains their time, by the same rule, each under its own columns. A stage where a tool has no record shows `n/a` for that tool, never 0. A tool with no data in the project has no column and is not named anywhere. With no data from either tool the command stops (exit 1) with one message naming both folders.
- **Dollars.** Each token kind times the price per million tokens of the record's model (longest matching model prefix of the price table). Sums are exact (whole pico-dollars, 1e-12 dollars, as BigInt) and cents are rounded half up once, when shown, so figures are estimates and shown parts may not add exactly to a shown total. A model with no price keeps its tokens, shows no dollars, is counted, and labels the figure `partial (n records without a price)`. `total dollars (est.)` is Kiro credits times the credit cost (`money.credit_cost` of the rates file, default 0.02) plus the Claude Code dollars; a line under the hours headline gives the estimated cost with its two parts. The credit cost is read as US dollars here.
- **Prices.** The built-in table is in `src/prices.mjs` with its source and as-of date; the explanation block prints the table in effect (one row per model prefix, marked built-in or rates file) and its date, and the built-in values are listed below. **The built-in values come from the AWS Bedrock price list (AWS Price List API, service `AmazonBedrockFoundationModels`, provider Anthropic, region us-east-1, on-demand standard tokens, global cross-Region inference profile rates), read on the as-of date.** Regional endpoints, priority tiers and batch use other rates, so set a `prices` entry for those, and a model the list does not name shows as `no price`. A model name is matched after removing a Bedrock ARN, a Region profile (`us.`, `eu.`, `global.`) and the `anthropic.` prefix, so `us.anthropic.claude-sonnet-4-5-20250929-v1:0` finds `claude-sonnet-4-5`. Write the prefixes of your own `prices` entries without those parts. Check the table against the current list before a release. To change one, add a reserved `prices` key to the rates file (a file with only reserved keys keeps the built-in hours): `{ "prices": { "<model prefix>": { "input": 3, "output": 15, "cache_write_5m": 3.75, "cache_write_1h": 6, "cache_read": 0.3 } } }`, in US dollars per million tokens, numbers of zero or more with at most 6 decimals. An entry replaces the built-in entry with the same prefix and leaves the others. A bad entry is refused with the file, the model prefix and the field named.
- **COCOMO lines.** The `Write`, `Edit` and `MultiEdit` tool calls of Claude Code that carry the written text count like Kiro's file writes (same windows, same excluded folders `aidlc/`, `.kiro/`, `.git/`, gross or net by `cocomo.lines`); a call whose result is marked as an error does not count. Without such calls a stage shows `n/a`. Hours never use tokens, dollars or credits.
- **History.** Claude Code removes its own old session files after a retention period (the `cleanupPeriodDays` setting of Claude Code, 30 days by default), and a figure that rests on them would vanish. So `report`, `export`, `dashboard` and `calibrate` also keep the Claude Code usage of the project in `aidlc/stage-credits-claude-history.json`: one row per message with its time, model and five token counts, named by a short hash (no session id, message id, text or folder). A run adds the records it reads, a message written more than once keeps its highest output, and a record that only the file still has is counted with the rest (stderr says how many). The first run creates the file and says so; an unchanged file is not rewritten; a file that cannot be used is left as it is, with a warning. Commit it like the rates file, or leave it out of git, as you prefer. `--no-history` neither reads nor writes it for that run. What it does not keep: Claude Code's file writes (the COCOMO lines of a removed session are gone) and the sessions themselves. It cannot bring back what was removed before its first run.
- The explanation block "How the hours are worked out" gets a sixth part, "About the Claude Code figures", only when Claude Code data exists. It ends with the price table in effect for the run (the built-in rows with any rates file entries applied, each row marked built-in or rates file). `combine` has no such table, because it uses the prices each export was made with.

**Built-in price table** (US dollars per million tokens; from the AWS Bedrock price list, global inference profile rates, us-east-1, on-demand, as of 2026-12-30; the same values are in `src/prices.mjs`, and a test checks that this table and the code agree):

| Model prefix | Input | Output | Cache write 5m | Cache write 1h | Cache read |
|---|---:|---:|---:|---:|---:|
| `claude-fable-5` | 10 | 50 | 12.5 | 20 | 1 |
| `claude-fable-5-1` | 10 | 50 | 12.5 | 20 | 0.25 |
| `claude-fable-5-2` | 8 | 40 | 10 | 16 | 0.2 |
| `claude-haiku-4-5` | 1 | 5 | 1.25 | 2 | 0.1 |
| `claude-haiku-5-5` | 0.1 | 0.5 | 0.125 | 0.2 | 0.01 |
| `claude-mythos-5` | 10 | 50 | 12.5 | 20 | 1 |
| `claude-mythos-5-1` | 10 | 50 | 12.5 | 20 | 0.25 |
| `claude-mythos-5-2` | 8 | 40 | 10 | 16 | 0.2 |
| `claude-opus-4-1` | 15 | 75 | 18.75 | 18.75 | 1.5 |
| `claude-opus-4-5` | 5 | 25 | 6.25 | 10 | 0.5 |
| `claude-opus-4-6` | 5 | 25 | 6.25 | 10 | 0.5 |
| `claude-opus-4-7` | 5 | 25 | 6.25 | 10 | 0.5 |
| `claude-opus-4-8` | 5 | 25 | 6.25 | 10 | 0.5 |
| `claude-opus-5` | 5 | 25 | 6.25 | 10 | 0.5 |
| `claude-opus-5-5` | 4 | 20 | 5 | 8 | 0.2 |
| `claude-opus-5-6` | 4 | 20 | 5 | 8 | 0.2 |
| `claude-sonnet-4-5` | 3 | 15 | 3.75 | 6 | 0.3 |
| `claude-sonnet-4-6` | 3 | 15 | 3.75 | 6 | 0.3 |
| `claude-sonnet-5` | 2 | 10 | 2.5 | 4 | 0.2 |
| `claude-sonnet-5-5` | 2 | 10 | 2.5 | 4 | 0.1 |
| `claude-sonnet-5-6` | 2 | 10 | 2.5 | 4 | 0.1 |

Where the list gives no 1 hour cache write price (`claude-opus-4-1`), the 5 minute price is used; `claude-mythos-5` lists only regional prices, so its global prices are those divided by 1.1. The longest matching prefix wins, so `claude-opus-5-5-…` is priced as `claude-opus-5-5`, not as `claude-opus-5`.

### HTML page with graphs (`--html`, `--force`) (since 1.8.0, graphs since 1.9.0)

`report` and `combine` accept `--html <file>` (or `--html=<file>`). The command prints its text exactly as before and also writes one HTML page with graphs and a small summary table. Warnings stay on standard error and are not in the page.

- `report` page: the headline and notes, a summary table (credits and estimated hours per intent), then bar charts: credits per intent, hours per intent (actual and the three manual estimates), estimated hours saved per intent. For each intent, in a section you can fold away: credits per stage and a timeline of the stage windows from the audit log, in UTC.
- `combine` page: the same kind of summary table and charts per intent and person (credits, hours, hours saved), and per intent the elapsed hours per stage summed over people. Exports hold no stage times, so `combine` draws no timeline.
- Since 1.9.0 the graphs replace the large stage table in the page. The value of each bar is in its label and in its hover text; the text report still prints the full table with every column.
- Each chart with more than one series has legend buttons: pressing one hides or shows that series and rescales the axis to what is left (useful when `COCOMO hours` dwarfs the others). Without the script every series is drawn. A missing figure (for example no `COCOMO hours`) draws no bar, and the chart says so. Colours are colour-blind safe (Okabe-Ito), and each chart has a text title and description for screen readers.

- The page is a plain, self-contained file: its CSS, its SVG graphs and its one small script are inside it, and it has no link, image or other outside resource, so it opens offline in any browser. The script only toggles series; it uses no network, no storage and no `eval`. Names are escaped, tables have captions and header cells with `scope`, numbers are right-aligned. It holds no date of its own (the timeline shows the audit times), so the same input gives the same file.
- An existing file is not replaced unless you give `--force`. Without it the command prints its figures, puts a message naming the file on standard error and exits with code 1. The file is written through a temporary file beside it and a rename, so a failure leaves an existing file whole. A folder that does not exist or a path that cannot be written gives a message and exit code 1. A command that stops with an error, or a `combine` with no usable file, writes no page.
- `--html` without a file name is a usage error.
- The tool only writes the file; it uploads nothing. To publish it, do that yourself, for example attach the file to a release or put it on a web page.

Run it from any folder inside the project: the project root is the nearest folder, going up, that holds an `aidlc` folder.

Exit codes: `0` ok; `1` an error stopped the run (missing data, unknown action, bad file name, no files given); `2` combine finished but skipped at least one file.

### Dashboard (`dashboard`) (since 1.12.0)

`dashboard <file.html>` writes one self-contained HTML page with a React app: a header with the headline figures, a card per intent (scope, level, progress bar, a mark per planned stage, the running stage, Kiro credits, Claude Code tokens, the estimated cost in dollars and hours saved), search and ordering (name, progress, credits, total dollars, hours saved), and a detail view per intent with the figures per stage (a keyboard-operable "Show models" control under each Claude Code stage lists its models), a UTC timeline of the stage windows and the "How the hours are worked out" block. A tool with no data has no figure on the page; `n/a` means the tool has no record in that stage, and `partial` (a word, with counts) marks dollars that leave out records. It takes the options `--intent` (repeatable), `--rates-file`, `--adjust-file`, `--no-llm-adjust` and `--force`, with the meaning they have for `report`, and fails with the same messages (no project, no usage from either tool, unknown intent, bad rates or adjustments file). On success it prints `Dashboard written to <file>: <n> intents.`; warnings go to standard error. An existing file is kept unless you give `--force`. The embedded data is version 2 (adds the Claude Code fields).

```mermaid
flowchart LR
  S[aidlc-state.md per intent] --> P[progress.mjs]
  A[audit windows, credits, hours rows] --> D[dashboard.mjs data builder]
  P --> D
  D -->|JSON, escaped| H[HTML page]
  B[dashboard/dist app.js and app.css] --> H
  H --> F[file written by the dashboard command]
```

Progress rules (from each intent's `aidlc-state.md`, lines like `- [x] reverse-engineering — EXECUTE`):

- Only stages marked `EXECUTE` count. The bootstrap stages `workspace-scaffold`, `workspace-detection` and `state-init` and the stages marked `SKIP` are left out.
- `[x]` (completed) and `[S]` (skipped by a jump) are done; `[-]` (in progress), `[?]` (awaiting approval) and `[R]` (revising) are the current stage; `[ ]` is planned.
- Progress is done divided by planned, as a whole percent. An intent whose state file is missing or has no planned stage shows `progress not available`; its credits and hours still show.
- A stage that has audit windows or credits but is not in the plan shows as `not in plan` in the detail view.

How the data reaches the page: the command builds plain JSON (numbers, not formatted text; times as ISO strings in UTC) and embeds it in a `<script type="application/json">` block, with `<`, `>`, `&` and the line separators U+2028 and U+2029 written as `\u` escapes so a name cannot end the block. The app reads the block when it starts. The explanation block is HTML made by the tool with every name escaped. The page holds no date of its own, so the same input gives the same file. It has no link, image, web font or other outside resource, uses no network, no storage and no `eval`.

The package itself stays free of dependencies. The React app lives in `dashboard/` and has its own `package.json` (React, React DOM, Vite and the React plugin, used only to build). Its build output, `dashboard/dist/app.js` and `dashboard/dist/app.css`, is committed and is what the command embeds, so using the command needs no install. To change the app, edit `dashboard/src/` and rebuild:

```
npm install --prefix aidlc-stage-credits/dashboard
npm run build --prefix aidlc-stage-credits/dashboard
```

If a built file is missing, the command stops with exit code 1, writes no page and names the missing file and these two commands.

## Hours saved (estimate)

The first line of `report` and `export` is the headline: estimated hours saved. For each stage, hours saved = manual hours (an estimate of what the stage costs a person by hand) minus the actual elapsed hours of the stage (its audit stage windows, wall clock; a window still open ends at the audit's last time). It is summed per intent and in total, may be negative, and is an estimate. `report` adds the columns `manual hours`, `actual hours` and `saved hours`; a stage without any rate shows `no rate` (counted as 0) and the headline says so.

Manual hours come from the intent's scope (the `scope` field in `intents.json`; missing means `default`):

- Built-in defaults for the scopes `poc`, `refactor`, `express` and `default`, with an hours value for each of the 33 stages (the three bootstrap stages are 0). Since 1.7.1 the built-in hours of `code-generation` and `deployment-execution` are higher; `combine` recomputes manual hours from the rates in effect, so combining gives the new hours for every export, including exports made with an earlier version.
- `aidlc/stage-credits-rates.json` in the project, when it exists, replaces the built-ins. `--rates-file <path>` replaces the project file and the built-ins completely. Layout (hours only, numbers of zero or more):

```
{ "express": { "default": 3, "stages": { "code-generation": 12 } } }
```

- For a stage the hours are: the scope's stage value, else the scope's `default`, else the `default` scope's stage value, else its `default`, else 0 marked `no rate`. A file that is missing, not valid JSON or misshapen is refused with a message naming the file, scope and stage.
- `combine` works out manual hours itself from the rates in effect and the scope and complexity level stored in each v3 or v4 export, and adds an hours block (headline, then scope, complexity, manual hours, actual hours, saved hours, adjusted manual hours and adjusted saved hours per person and intent). A v2 export, or a v3 one with an empty level, has no complexity: it uses the medium figures and shows `no complexity`; the headline counts them. A v1 export has no scope or hours: its hours are blank, it is left out of the hours figures, and the report says how many files were left out.

### How the hours are worked out (explanation block) (since 1.10.0, rewritten in 1.14.0)

`report` and `combine` end their text output, and `report --html`, `combine --html` and the dashboard end their page, with a block "How the hours are worked out". It is added after everything that was printed before. Every figure is written with the word "hours" (`manual hours`, `actual hours`, `saved hours`, `adjusted manual hours`, `adjusted saved hours`, `COCOMO hours`, `lines per hour`), never `h` or `adj`. The block has five parts, in this order:

1. **What each figure means.** For `manual hours`, `actual hours`, `saved hours`, `adjusted manual hours` (with the 0.25 to 4.0 limit), `adjusted saved hours`, `COCOMO hours` and the complexity level: a one-sentence definition, the formula and a worked example computed from your own data (the first intent of the report and its first stage with manual hours above 0 and an actual time; when there is none, the block says so). Then what `no rate`, `no complexity`, `*` and `n/a` mean.
2. **Settings in effect.** Where the hours table comes from (the built-in table, `aidlc/stage-credits-rates.json`, or the file given with `--rates-file`; that path is never printed), the complexity limits, the COCOMO settings and calibration factors, and the adjustments state, each with how to change it. For `combine` it says that `COCOMO hours` and the multipliers come from the exports as their authors computed them, and that manual hours are recomputed from the hours table in effect.
3. **The hours table in effect.** One table for each scope the run uses, with a caption naming the scope and the source, the intents and levels that use it, one row per stage (in the tool's stage order) and the small, medium and large hours with two decimals. The levels in use are marked `(used)`. A figure that comes from a default and not from the stage's own entry is marked `^`. Stages with 0 hours at every level are named in one line under the table. A scope with no entry in the rates file shows the table of the `default` scope and says so; an intent with no scope uses `default`. In `combine` the table is computed from the rates of the machine running it, because exports hold no manual hours.
4. **How to change the hours table.** Put the table in `aidlc/stage-credits-rates.json` in the project root, or pass `--rates-file <path>` to `report`, `export`, `combine`, `dashboard`, `adjust` or `calibrate` (it replaces the project file for that run). The file replaces the built-in table completely; a stage that is not listed falls back to the scope's `default` hours and then to the `default` scope; numbers must be zero or more, and a bad file is refused with a message naming the file, scope and stage. A short JSON example, how to start (copy the rows of the printed table; the built-in table has 33 stages in 4 scopes), how to see the effect (run the command again) and that `calibrate --yes` changes only the COCOMO factors.
5. **Inputs per intent** (`report`: scope, points as stages plus requirement IDs, level, lines counted for COCOMO, the COCOMO figure and the stages without a rate) or **per intent and person** (`combine`: scope, level and `COCOMO hours`).

In the text every line of the block is at most 100 characters. On the page it is a section with an `h2`, five `h3` parts, lists and tables with captions; in the dashboard the same section sits in the explanation, and a wide table scrolls inside its own frame. `export` is unchanged. `combine` prints no block when it prints `Estimated hours saved: not available (no export has hours).`.

### COCOMO II baseline (`COCOMO hours`)

Beside `manual hours` and `adjusted manual hours`, `report` shows a third, independently computed estimate, `COCOMO hours`: the COCOMO II.2000 Post-Architecture effort in hours for the code written, computed once per intent and split to its stages by share of lines. It is shown for comparison only: it is not used for `saved hours`, `adjusted saved hours` or the headline, and nothing combines the three figures.

- Size: the lines added in the project files Kiro or Claude Code wrote during the stage's audit windows (the same count as `changed files` in `artifacts`, which lists Kiro's writes; `aidlc/`, `.kiro/` and `.git/` are left out, tests and documentation count). The tool does not run git for it. A stage with no counted lines has no figure and shows `n/a`, never 0. With no recorded file writes, every stage shows `n/a`.
- Formula: `PM = A x KLOC^B x (product of the 17 effort multipliers)`, `KLOC = lines / 1000`, `B = 0.91 + 0.01 x (sum of the 5 scale factors)`, hours = `PM x hours per person-month`. Defaults: `A` 2.94, every scale factor and multiplier nominal (the scale factors sum to 18.97, so `B` = 1.0997; every multiplier is 1.00), 152 hours per person-month. Example: 10 KLOC, all nominal, is about 36.99 person-months, about 5,622 hours.
- The figure is computed once per intent, on the total lines of the stages that have lines, and split to the stages by their share of those lines, so the shares add up to the intent figure. The intent subtotal shows the intent figure and TOTAL the sum of the intent figures. A running intent's shares move as it gains lines. Because `B` is above 1, the intent figure is larger than the sum of separate per-stage runs (3,000 and 1,000 lines give the figure for 4,000 lines, split 3 to 1). The `COCOMO hours` figure sits on the subtotal and TOTAL rows and covers the stages that wrote lines; the other stages show `n/a`. (Before 1.7.2 a `cocomo h: ... over n of m stages` line was printed under the table; it is gone.)
- COCOMO II was calibrated on projects of about 2 KLOC and up; for the few hundred lines of a typical stage the figure is a rough reference, not a precise one. Since 1.11.0 you can calibrate it to this team's `manual hours` with `calibrate` (below).

The optional `cocomo` block of the rates file (a reserved key, not a scope) overrides the defaults. Every field is optional:

```
{
  "cocomo": {
    "a": 2.94,
    "hours_per_person_month": 152,
    "scale": { "PREC": "nominal", "FLEX": "high" },
    "multipliers": { "CPLX": "high", "RELY": "low" }
  }
}
```

`scale` takes any of `PREC`, `FLEX`, `RESL`, `TEAM`, `PMAT`; `multipliers` takes any of `RELY`, `DATA`, `CPLX`, `RUSE`, `DOCU`, `TIME`, `STOR`, `PVOL`, `ACAP`, `PCAP`, `PCON`, `APEX`, `PLEX`, `LTEX`, `TOOL`, `SITE`, `SCED`. Each is a rating name: `very_low`, `low`, `nominal`, `high`, `very_high` or `extra_high`. A rating the model gives no value for (a `-` in the tables below) is refused, as is an unknown key, name or rating, a `scale` or `multipliers` that is not an object, or an `a` or `hours_per_person_month` that is not a number above zero; the message names the file and the field (for example `Rates file r.json: cocomo.multipliers.RELY has no value for rating "extra_high".`), the command exits 1 and no figures are printed. Layering is the same as for the rates: the project file replaces the defaults, `--rates-file` replaces the project file and the defaults, and blocks are never merged. A file that holds only `cocomo` (and `assistant` or `complexity`), with no scopes, sets the COCOMO settings and keeps the built-in hours rates.

#### Calibrating `COCOMO hours` (since 1.11.0)

The published COCOMO II model does not know this team, so its hours can be far from the rates table. Three optional fields of the `cocomo` block fix that:

```
{
  "cocomo": {
    "factor": 0.5,
    "factors": { "express": 0.32, "bugfix": 1.2 },
    "lines": "net"
  }
}
```

- `factor` and `factors` are correction factors, numbers above zero, that multiply the COCOMO figure of an intent. `factors` is per scope (the intent's scope); a scope not named there uses `factor`, and without `factor` it uses 1. The intent figure and every stage share are multiplied, so the subtotal, TOTAL and the exported `cocomo_hours` are the calibrated figures. `saved hours`, `adjusted saved hours` and the headline do not change.
- `lines` is `"gross"` (the default, the count described above: every line added by every write) or `"net"`. With `net` each file counts once per intent: a file whole-written more than once counts only its last whole write plus the lines added after it; an edit counts its added lines minus its removed lines (a file never counts below 0); appends count their lines; a file's lines belong to the stage of its last write. The excluded folders are the same for both.
- A value that is not valid (a factor not above zero, `lines` other than `gross` or `net`) is refused like the other `cocomo` fields, with the file and field named.

`aidlc-stage-credits calibrate [--rates-file <path>] [--yes]` works out the factors for you:

- It reads what `report` reads and works from the uncalibrated figures (factor 1), so a rerun gives the same factors and nothing compounds. It uses `manual hours` as the report shows it (scope and complexity level, no adjustments) and the line setting in effect.
- One factor per scope = the sum of `manual hours` divided by the sum of uncalibrated `COCOMO hours`, over the intents of that scope that have lines and a `manual hours` above zero.
- It prints a table with one row per scope: the scope, the intents used, their lines, `manual hours`, uncalibrated `COCOMO hours`, the factor (three decimals) and the resulting lines per hour; then the intents used. A scope resting on one or two intents is marked: its factor is unreliable.
- Without `--yes` it writes nothing and ends with the file it would write. With `--yes` it sets `cocomo.factors` in the rates file in effect (`--rates-file`, else `aidlc/stage-credits-rates.json`, created when absent, holding only `cocomo` so the built-in hours stay), keeps every other key and any hand-set factor of a scope it did not compute, writes through a temporary file and a rename, and prints the path written.
- With no intent that has lines and `manual hours` above zero it says so and exits 1. Errors for a bad rates file, no project, no usage data from either tool or no intents are the same as for `report`. It starts no program.

Calibrating to `manual hours` makes `COCOMO hours` agree with the rates table on average per scope; it does not make the COCOMO figure independent of it any more. The explanation block shows the line setting, the factors in effect and, per intent, the factor and the lines per hour (for example `COCOMO hours: 101.02 (factor 0.320, 7.2 lines per hour)`). It shows them only when the rates file holds `factor`, `factors` or `lines`, so a file without them prints exactly what 1.10.0 did. `combine` then adds a note that the exported figures may be calibrated differently per person.

Published COCOMO II.2000 values built into the tool (check them against the model manual):

Scale factors (`B = 0.91 + 0.01 x sum`):

| Factor | very_low | low | nominal | high | very_high | extra_high |
|---|---|---|---|---|---|---|
| PREC | 6.20 | 4.96 | 3.72 | 2.48 | 1.24 | 0.00 |
| FLEX | 5.07 | 4.05 | 3.04 | 2.03 | 1.01 | 0.00 |
| RESL | 7.07 | 5.65 | 4.24 | 2.83 | 1.41 | 0.00 |
| TEAM | 5.48 | 4.38 | 3.29 | 2.19 | 1.10 | 0.00 |
| PMAT | 7.80 | 6.24 | 4.68 | 3.12 | 1.56 | 0.00 |

Effort multipliers (`-` = no value, refused):

| Multiplier | very_low | low | nominal | high | very_high | extra_high |
|---|---|---|---|---|---|---|
| RELY | 0.82 | 0.92 | 1.00 | 1.10 | 1.26 | - |
| DATA | - | 0.90 | 1.00 | 1.14 | 1.28 | - |
| CPLX | 0.73 | 0.87 | 1.00 | 1.17 | 1.34 | 1.74 |
| RUSE | - | 0.95 | 1.00 | 1.07 | 1.15 | 1.24 |
| DOCU | 0.81 | 0.91 | 1.00 | 1.11 | 1.23 | - |
| TIME | - | - | 1.00 | 1.11 | 1.29 | 1.63 |
| STOR | - | - | 1.00 | 1.05 | 1.17 | 1.46 |
| PVOL | - | 0.87 | 1.00 | 1.15 | 1.30 | - |
| ACAP | 1.42 | 1.19 | 1.00 | 0.85 | 0.71 | - |
| PCAP | 1.34 | 1.15 | 1.00 | 0.88 | 0.76 | - |
| PCON | 1.29 | 1.12 | 1.00 | 0.90 | 0.81 | - |
| APEX | 1.22 | 1.10 | 1.00 | 0.88 | 0.81 | - |
| PLEX | 1.19 | 1.09 | 1.00 | 0.91 | 0.85 | - |
| LTEX | 1.20 | 1.09 | 1.00 | 0.91 | 0.84 | - |
| TOOL | 1.17 | 1.09 | 1.00 | 0.90 | 0.78 | - |
| SITE | 1.22 | 1.09 | 1.00 | 0.93 | 0.86 | 0.80 |
| SCED | 1.43 | 1.14 | 1.00 | 1.00 | 1.00 | - |

`export` stores each stage's figure as `cocomo_hours` (see Export format) and `combine` shows `COCOMO hours` from those stored values, with `n/a` for a stage without one. `combine` never recomputes it, so `--rates-file` on `combine` does not change it.

### Content-adjusted hours

The rate-table hours stay as they are. Beside them the tool shows `adjusted manual hours` (manual hours times a multiplier) and `adjusted saved hours` (adjusted manual hours minus actual hours), per stage, per intent subtotal and in total, and the headline ends with `Adjusted: <n> hours saved (manual <n> hours).` A stage with no entry has multiplier 1, so both figures match.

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

A multiplier must be a positive number. It is limited to 0.25 to 4.0: a limited row shows `*` after its adjusted manual hours and a footnote explains it. An invalid file stops the run with a message naming the file, intent and stage. An entry for a stage that is not in the run is ignored with a warning on stderr; an entry for an intent of the space that the run leaves out (with `--intent`, or not the active intent for `export`) is ignored silently, and one for an intent that does not exist gives a warning. `--no-llm-adjust` does not read the file and uses multiplier 1 everywhere (also in `combine`). The tool itself never judges content: `adjust` (below) asks an assistant you name, or Kiro writes the file when the person asks (see `SKILL.md`), using `artifacts`.

### The `adjust` command

`aidlc-stage-credits adjust` works out one multiplier per stage and writes the adjustments file, so you do not have to write it by hand. It gathers the same evidence as `artifacts` (file names, counts, commit hashes, changed file names; never file contents) with each stage's rate-table hours, sends it to a command-line assistant program you name, checks the reply and writes `aidlc/stage-credits-adjustments.json` (or the file named by `--adjust-file <path>`).

- Intents: the active intent by default; `--intent <name>` (repeatable) names others; `--all` covers every intent of the space. A stage with `no readable artifact` is not sent and is counted as skipped.
- The assistant: `--assistant <command>` (split on spaces, started without a shell; no quoting), else the optional `assistant` entry of the rates file, as text or as a list for a path with spaces (`{ "assistant": ["/opt/my tools/llm", "--json"] }`). There is no default assistant: with neither set the command refuses and says how to set one. A rates file that holds only `assistant` (no scopes) sets the command and nothing else: the built-in rates stay in effect. A rates file with scopes replaces the built-in rates, as always. The program gets the prompt on standard input and must answer on standard output.
- Consent: without `--yes` it prints what would be sent (intents, stages, number of files and commits, the command and where it came from), starts nothing, writes nothing and exits 0. With `--yes` it prints the same lines and carries on. `adjust` is the only command that starts a program or sends stage information anywhere; `report`, `export`, `combine` and `artifacts` stay offline.
- `--timeout <seconds>` (default 300) stops an assistant that does not answer.
- The reply is a JSON object, `{ "<intent>": { "<stage>": { "multiplier": 1.5, "basis": ["short reason"] } } }`, plain, in a fenced block or inside prose. A reply with no JSON, an intent or stage that was not asked about, or a multiplier that is missing, not a number or not above zero changes nothing: no file is written and the exit code is 1. A multiplier outside 0.25 to 4.0 is accepted, written as given, and limited and marked when the report reads it.
- The file: entries of the stages the reply covers are replaced; every other entry and intent, including ones written by hand, is kept. It is written in one step (a temporary file, then a rename) with intents and stages in sorted order, so the same reply gives the same bytes. An existing file that is not valid stops `adjust` before the assistant starts and is left untouched.
- Output: the file path, the number of stages adjusted, limited and skipped, and one line per stage with the old multiplier (or `none`), the new one and the first `basis` line; then a reminder that `report` shows the adjusted figures as an estimate.

`artifacts` lists, for each stage of the active intent (or the named ones):

- `files`: the files in the stage's folders of the intent record;
- `changed files`: the project files Kiro wrote while the stage ran, delegated agents included, with the number of writes and the lines added and removed. They come from Kiro's session records (`fs_write`, `str_replace` and `fs_append` calls), so they are found whether the work was committed during the stage, committed later or never committed, and each stage counts only its own writes. Files under `aidlc/`, `.kiro/` and `.git/`, and files outside the project, are left out. A write whose result failed is left out; an interrupted one is kept, as it may have taken effect;
- `commits`: git commits made while the stage ran;
- `changes committed later`: for each changed file, the first commit after the stage start that holds it (that commit may also hold other work);
- `not committed`: changed files no commit holds yet.

`artifacts` only reads. A folder without git, or no Kiro session for the project, gives a warning; a stage with nothing prints `no readable artifact`. Changes made outside Kiro show only through their commits.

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
- `~/.claude/projects/<project folder>/**/*.jsonl` (Claude Code session files; see "Claude Code usage"): assistant records with `message.usage`, `message.id`, `message.model`, `timestamp`, `sessionId` and `cwd`, and the `Write`, `Edit` and `MultiEdit` tool calls. Nothing else is read from them, and no text of a prompt or a reply is stored or printed.
- `aidlc/stage-credits-rates.json` (optional) and the file named by `--rates-file`.
- `aidlc/stage-credits-adjustments.json` (optional) and the file named by `--adjust-file`; `artifacts` also lists the files under the intent's stage folders, reads the write calls in each session's `messages.jsonl` and `sub-executions/*.jsonl`, and runs `git log` (read-only). `adjust` reads the same things as `artifacts`, then writes the adjustments file.
- `aidlc/active-space` (default space: `default`), `aidlc/spaces/<space>/intents/intents.json` (the `dirName` of each intent; without it, the intent folders, skipping names that start with a dot) and `aidlc/spaces/<space>/intents/active-intent` (only `export` uses it).
- The audit files of each intent under `aidlc/spaces/<space>/intents/<intent>/audit/*.md` (`STAGE_STARTED` / `STAGE_COMPLETED` / `STAGE_SKIPPED` rows; a skip ends the stage's window like a completion).

Each credit record goes to the stage window that contains its timestamp, across all selected intents (the latest-starting window wins on overlap). Credits outside every window appear once on the "outside any stage" line. In the report, a stage still open at the end of an intent's audit ends at that audit's last time.

## Export format

Format version 6. JSON: `format_version`, `tool_version`, `person`, `intent`, `scope`, `complexity` (`small`, `medium`, `large`, or empty for no complexity), `exported_at`, `credit_cost` (the credit cost used, once) and `prices_as_of` (the as-of date of the built-in price table, once), `stages` (each with `stage`, `credits`, `elapsed_hours`, `multiplier`, 0.25 to 4.0, `cocomo_hours`: the COCOMO II hours as a number or null for a stage with no figure, and `claude`: null for a stage with no Claude Code record, else `tokens` (without the cache reads), `cache_read_tokens`, `pico_dollars`, `unpriced_records`, `incomplete_records` and `models`, a list of `model`, `records`, `tokens`, `cache_read_tokens`, `pico_dollars` and `unpriced_records`), `outside` and `outside_claude` (the same block for what is outside any stage). `pico_dollars` is the exact dollar estimate in whole pico-dollars (1e-12 dollars) written as text, so sums never lose a cent. CSV: the columns `format_version,tool_version,person,intent,scope,complexity,exported_at,kind,stage,credits,elapsed_hours,multiplier,cocomo_hours,credit_cost,prices_as_of,claude_tokens,claude_cache_read_tokens,claude_pico_dollars,claude_unpriced_records,claude_incomplete_records`, one row per stage (`kind` is `stage`; an empty `cocomo_hours` or empty `claude_*` means none) and one last row with `kind` `outside`; the per-model figures are in the JSON form only, and the reader accepts exactly the columns of a known version. Manual hours are not stored; `combine` multiplies its own rate-table hours by each stage's multiplier. `combine` adds the exported tokens and pico-dollars per person and stage and never recomputes prices; it uses each export's own credit cost for its Kiro credits (this machine's for an export before version 6, with a note) and prints one note when the exports carry different price table dates. Version 1 (no scope, no hours), version 2 (no complexity), version 3 (no multiplier, read as 1), version 4 (no `cocomo_hours`) and version 5 (no Claude Code figures) files are still read; a version above 6 is refused with its version named. An export holds nothing else: no paths, file names, line counts, commit hashes, basis text, session ids, project names or prompts.

## Tests

From the project root: `node --test "aidlc-stage-credits/test/*.test.mjs"` and `node --test aidlc-stage-credits/dashboard/test/model.test.mjs` (the dashboard's pure helpers). From this folder: `npm test` runs both.

`test/figures.test.mjs` is the figure check: anonymized records and stage windows under `test/fixtures/real-sample/` against `expected.json`. While `confirmed_by_hand` in `expected.json` is `false`, the expected figures come from this tool's own output and have not been compared with Kiro's usage page; compare them by hand and set it to `true`. The Claude Code figures are checked in `test/usage.test.mjs` against `test/fixtures/claude-sample/expected.json`, worked out by hand from three invented sessions (including repeated message ids, bad lines, `<synthetic>` lines, an unknown model and a missing count); `test/claude-usage.test.mjs` runs the report, export, combine, dashboard and calibrate paths on hand-made Claude Code sessions, and `test/usage.test.mjs` generates a 100 MB session folder and checks it is read in 10 seconds or less.

CI (`.github/workflows/test.yml`) runs the tests on Node 22 on every push and pull request.

To share the tool, copy the `aidlc-stage-credits/` folder into another project (`SKILL.md` is at its root).

## Known limits

- Credits between stages, or in a stage resumed later, show on the "outside a stage" line.
- A stage with several starts (re-entry) is summed over all its windows; a stage never completed runs to now.
- Stages that start and finish at the same second (bootstrap stages) get no credits.
- Person names are compared exactly: "Ana" and "ana" are two people.
- The figure check has not yet been confirmed against Kiro's own usage page (see Tests).

# aidlc-credit-counter

> **Disclaimer:** This is ongoing research and part of a personal project. It is not an official Kiro or AI-DLC product. Figures, estimates and behavior may change or be wrong, so treat the output as indicative only.

A small Kiro skill and CLI that reports how many Kiro credits and how much Claude Code usage (tokens and an estimated cost in dollars) each AI-DLC stage used, and estimates the hours saved. It reads Kiro's session records, Claude Code's session files and the AI-DLC audit trail, and attributes usage to stages by timestamp. No dependencies, Node 22 or newer.

The tool lives in [`aidlc-stage-credits/`](aidlc-stage-credits/README.md). This repository was built with AI-DLC, so it also holds the workflow record in `aidlc/`.

## Install

### Prerequisites

- Node.js 22 or newer (`node --version` to check)
- Kiro and/or Claude Code, with at least one session in the project you want to measure (a tool with no data for the project is left out; with neither, the command stops with a message naming both folders)
- A project that uses AI-DLC (it needs an `aidlc/` folder with an audit trail)

There are no dependencies to install.

### 1. Get the code

```
git clone https://github.com/protzetter/aidlc-credit-counter.git
cd aidlc-credit-counter
```

### 2. Pick one way to run it

Option A: install the command globally. The package is private, so install from the folder, not from the npm registry.

```
npm install -g ./aidlc-stage-credits
aidlc-stage-credits --help
```

Option B: run it without installing.

```
node aidlc-stage-credits/bin/aidlc-stage-credits.mjs --help
```

Option C: copy it into the project you want to measure, so the Kiro skill can find it. From that project's root:

```
cp -R /path/to/aidlc-credit-counter/aidlc-stage-credits ./aidlc-stage-credits
```

The tool finds the project root by walking up from where you run it until it finds an `aidlc/` folder, so run it from anywhere inside the measured project.

### 3. Add the Kiro skill (optional)

`aidlc-stage-credits/SKILL.md` lets Kiro run the report at each stage gate. Copy the folder into your project's skills directory:

```
mkdir -p .kiro/skills
cp -R aidlc-stage-credits .kiro/skills/aidlc-stage-credits
```

`SKILL.md` calls `node aidlc-stage-credits/bin/aidlc-stage-credits.mjs`, or `aidlc-stage-credits` when the command is installed globally (Option A). With Option A, the global command is the simplest setup for the skill.

### Update and uninstall

```
git pull
npm install -g ./aidlc-stage-credits    # reinstall to update
npm uninstall -g aidlc-stage-credits    # remove
```

## Quick start

From inside a project that uses AI-DLC:

```
aidlc-stage-credits
```

or, if you did not install it globally:

```
node aidlc-stage-credits/bin/aidlc-stage-credits.mjs
```

## Commands

| Command | What it does |
|---------|--------------|
| `aidlc-stage-credits [report]` | Prints credits (Kiro), tokens and dollars (Claude Code) per stage for the active intent. Writes nothing, unless you add `--html <file>`. |
| `aidlc-stage-credits export <file.json\|file.csv>` | Prints the table and writes your figures to a file. |
| `aidlc-stage-credits combine <file>...` | Merges exports from several people into a team report. Takes `--html <file>` too. |
| `aidlc-stage-credits dashboard <file.html>` | Writes one offline HTML dashboard with every intent, a progress bar per intent and a detail view per intent. Needs no network. |
| `aidlc-stage-credits artifacts` | Lists, per stage, the files, changed files and commits an assistant can judge. Read-only. |
| `aidlc-stage-credits adjust` | Works out a multiplier per stage with an assistant program and writes the adjustments file. Only with `--yes`. |
| `aidlc-stage-credits init [--hourly-rate <n>] [--currency <code>] [--rates-file <path>] [--force]` | Writes a rates file to edit: the built-in hours table, the complexity limits and the `money` entry (`credit_cost` 0.02). The file is `aidlc/stage-credits-rates.json`, or the path you give. Keeps an existing file unless you add `--force`. |
| `aidlc-stage-credits calibrate` | Works out one COCOMO correction factor per scope from the manual hours and shows it. Writes `cocomo.factors` into the rates file only with `--yes`. |

Every command that reads usage (`report`, `export`, `dashboard`, `calibrate`) also takes `--no-history`: it leaves the Claude Code history file out of that run (see "Claude Code usage").
See the [package README](aidlc-stage-credits/README.md) for options, export format, exit codes and known limits. For how every hour figure is calculated, and how `adjust` and `calibrate` change them, read the [estimation user manual](docs/estimation_user_manual.md).

Since 1.10.0 the text of `report` and `combine`, and the `--html` pages, end with a block "How the hours are worked out". Since 1.14.0 the block has five parts: what each figure means (a definition, a formula and a worked example from your own first intent for `manual hours`, `actual hours`, `saved hours`, `adjusted manual hours`, `adjusted saved hours`, `COCOMO hours` and the complexity level, plus what `no rate`, `no complexity`, `*` and `n/a` mean), the settings in effect (each with how to change it), the hours table in effect for every scope in the run (one table per scope with the stage rows and the small, medium and large hours, the levels in use marked), how to change the hours table (the file `aidlc/stage-credits-rates.json` or `--rates-file`, the rules and a JSON example), and the inputs per intent. Every figure says "hours" in words. `export` does not print the block; in `combine` the table is computed from the rates of the machine running it.
Since 1.15.0 `actual hours` leaves out the time spent waiting for you: the wait at an approval gate, any pause of 15 minutes or more before a message of yours, and any stretch of 3 hours or more with no audit event.

## Claude Code usage (since 1.16.0)
Claude Code keeps one JSON-lines file per session under `~/.claude/projects/<project folder>/`. The tool reads those files, offline and read-only, and shows Claude Code beside Kiro in `report`, `dashboard`, `export` and `combine`; `calibrate` uses its file writes for the COCOMO lines.
- **Which sessions.** Folders whose name starts with your project path (Claude Code writes every character that is not a letter or digit as a dash). Each record must also have been made in the project folder or inside it.
- **Tokens.** Input, output, cache read and cache write tokens of each assistant message, counted once per message. Cache reads (the context Claude Code re-reads on every turn, usually most of all tokens) are shown beside the token count, not inside it.
- **Dollars (an estimate).** Each token kind times the price per million tokens of the message's model. The built-in prices come from the AWS Bedrock price list (on-demand, global inference profile rates, read on the date shown in the explanation block). Override them with a `prices` entry in the rates file. A model without a price keeps its tokens and is marked `partial`. This is a list-price estimate, not your bill: on a subscription plan you do not pay per token.
- **Total cost.** Kiro credits times `money.credit_cost` (default 0.02 US dollars, the Kiro Power plan rate) plus the Claude Code dollars. The dashboard shows it as "Estimated cost".
- **Same stages.** Kiro and Claude Code records go to the stage window that contains their time. A stage where a tool has no record shows `n/a` for that tool, never 0.
- **COCOMO lines.** The `Write`, `Edit` and `MultiEdit` calls of Claude Code count like Kiro's file writes. Hours never use tokens, dollars or credits.
- **History file.** Claude Code deletes its own old session files (after 30 days by default). So the tool also keeps the usage of the project in `aidlc/stage-credits-claude-history.json`: one row per message with its time, model and token counts, named by a short hash. It holds no text, paths or session ids. Commit it like the rates file, or leave it out of git. `--no-history` leaves it out of a run.
Details, the price table and every rule are in the [package README](aidlc-stage-credits/README.md#claude-code-usage-since-1160).
## HTML page with graphs (`--html`)

`report` and `combine` take `--html <file>`: the command prints its text as usual and also writes one self-contained HTML page with graphs: bar charts of credits, hours (actual and the three manual estimates) and hours saved per intent, credits per stage, and for `report` a timeline of the stage windows in UTC. A small summary table replaces the full stage table, and each bar's value is in its label and hover text; the text report keeps the full table. Legend buttons hide or show a series and rescale the axis. Everything is inline (CSS, SVG and one small script), with no outside resource and no date of its own. An existing file is replaced only with `--force`. The page is a plain file you open or share yourself; the tool uploads nothing. To publish it, attach it to a release or put it on a web page.

```
aidlc-stage-credits --html report.html
aidlc-stage-credits combine ana.json bo.json --html team.html --force
```

## Dashboard (`dashboard`)

`aidlc-stage-credits dashboard <file.html> [--intent <name>]... [--rates-file <path>] [--adjust-file <path>] [--no-llm-adjust] [--force]` writes one self-contained HTML page, built with React, that you open from disk. It reads what `report` reads, so the figures are the same.

- A title ("AI-DLC Project Dashboard"), a short project description taken from the "Product Purpose" section of `PRODUCT.md` (left out when the file or section is missing), and a row of boxes (since 1.15.0): estimated hours saved, the value of those hours, the estimated cost, the Kiro credits used, the Claude Code tokens (when Claude Code has data), the number of intents and the time of the newest audit entry. The value box is the hours saved times `money.hourly_rate` and reads "not set" until you set one; the estimated cost box is the Kiro credits times `money.credit_cost` (default 0.02 US dollars, the Kiro Power plan rate) plus the Claude Code dollars. See "Money" and "Claude Code usage".
- A strip of filter buttons above the cards (all, complete, in progress, negative hours). The default order is "needs attention first": intents in progress, then those with negative hours, then the rest by name.
- One card per intent with its scope, complexity level, credits and estimated hours saved. A finished intent is a single line ("Complete · 7 of 7 stages"); an unfinished one also shows a progress bar, a row of small marks (one per planned stage) and the stage that is running now. You can search, and order by name, progress, credits or hours saved.
- A click on a card opens that intent: figures per stage (state, credits, actual, manual, saved, adjusted and COCOMO hours, with the `no rate` and `limited` marks), a timeline of the stage windows in UTC, and the same "How the hours are worked out" block as `report`.
- An intent has its own address (`#intent=<name>`), so the browser's Back button, reload and Esc work. It follows the light or dark setting of your system (a button switches it for the session) and works from a 360 px phone width up. The page loads nothing from the network: the app, its styles and its data are inside the file.

Progress is counted from `aidlc-state.md` in each intent's folder: the stages marked `EXECUTE` (the three bootstrap stages and stages marked `SKIP` do not count). A stage is done when its box is `[x]` or `[S]`; `[-]`, `[?]` and `[R]` mark the stage running now (in progress, awaiting approval, revising). Progress is done stages divided by planned stages. An intent without a readable state file shows `progress not available`; its other figures still show.

The command refuses to replace an existing file unless you add `--force`. The built app is committed in `aidlc-stage-credits/dashboard/dist/`, so the command needs nothing installed. To change the app, edit `aidlc-stage-credits/dashboard/src/` and rebuild (this needs Node and network once):

```
npm install --prefix aidlc-stage-credits/dashboard
npm run build --prefix aidlc-stage-credits/dashboard
```

## Adjust the hours estimate (`adjust`)

`adjust` refines the hours-saved estimate by asking an assistant program for one multiplier per stage (0.25 to 4.0) and writing them to `aidlc/stage-credits-adjustments.json`. It is the only command that starts a program or sends anything (stage names, rate-table hours, file names, counts and commit hashes; never file contents), and it does nothing until you add `--yes`.

```
aidlc-stage-credits adjust --assistant 'claude -p'          # preview, sends nothing
aidlc-stage-credits adjust --assistant 'claude -p' --yes    # run it
aidlc-stage-credits                                         # see adjusted manual hours / adjusted saved hours
```

With Kiro CLI, use its non-interactive chat mode as the assistant. It takes the prompt as a positional argument (`kiro-cli chat --no-interactive "your prompt here"`):

```
aidlc-stage-credits adjust --assistant 'kiro-cli chat --no-interactive' --yes
```

The assistant must read a prompt on standard input and answer once on standard output, so use its non-interactive flag. Options, reply format and exit codes are in the [package README](aidlc-stage-credits/README.md#the-adjust-command).

## Money (`money`)
The optional `money` entry of the rates file (a reserved key, not a scope) sets the amounts behind the value and cost boxes of the dashboard (since 1.15.0):
```
{ "money": { "hourly_rate": 100, "credit_cost": 0.02, "currency": "USD" } }
```
`hourly_rate` is the cost of one hour of manual work; without it the value box reads "not set". `credit_cost` is the cost of one Kiro credit and defaults to 0.02 (Kiro Power plan: 200 US dollars for 10,000 credits); use 0.04 if you pay the overage price. `currency` is a three-letter code, default `USD`. These are assumptions, not your invoice.

## Rate table (calibrate it to your own team)

`manual hours` is the hours a person would need to do a stage by hand. It comes from a rate table of hours per stage and scope. The built-in numbers are a starting point, not a measurement. Replace them with your own calibration.

Built-in hours at `medium` complexity (the three bootstrap stages are 0 everywhere):

| Stage | express | poc | refactor | default |
|---|---|---|---|---|
| intent-capture | 1 | 1 | 1 | 2 |
| market-research | 2 | 1 | 2 | 4 |
| feasibility | 2 | 1 | 2 | 4 |
| scope-definition | 1 | 1 | 2 | 3 |
| team-formation | 0.5 | 0.5 | 1 | 1 |
| rough-mockups | 2 | 1 | 2 | 4 |
| approval-handoff | 0.5 | 0.5 | 0.5 | 1 |
| reverse-engineering | 4 | 2 | 6 | 6 |
| practices-discovery | 2 | 1 | 2 | 3 |
| requirements-analysis | 4 | 2 | 4 | 8 |
| user-stories | 3 | 1.5 | 3 | 6 |
| refined-mockups | 4 | 2 | 4 | 8 |
| domain-design | 4 | 2 | 4 | 8 |
| units-generation | 2 | 1 | 2 | 4 |
| contract-design | 3 | 1.5 | 3 | 6 |
| delivery-planning | 2 | 1 | 2 | 4 |
| functional-design | 4 | 2 | 4 | 8 |
| nfr-requirements | 2 | 1 | 2 | 4 |
| nfr-design | 2 | 1 | 2 | 4 |
| infrastructure-design | 3 | 1.5 | 3 | 6 |
| code-generation | 89.6 | 44.8 | 89.6 | 134.4 |
| build-and-test | 6 | 3 | 6 | 10 |
| ci-pipeline | 4 | 2 | 4 | 6 |
| deployment-pipeline | 4 | 2 | 4 | 6 |
| environment-provisioning | 4 | 2 | 4 | 8 |
| deployment-execution | 11.2 | 5.6 | 11.2 | 22.4 |
| observability-setup | 4 | 2 | 4 | 8 |
| incident-response | 3 | 1.5 | 3 | 6 |
| performance-validation | 4 | 2 | 4 | 8 |
| feedback-optimization | 2 | 1 | 2 | 4 |

A stage that a scope does not list falls back to that scope's `default` (express 3, poc 1.5, refactor 3, default 6). An intent's scope comes from `intents.json`. Its complexity (small, medium or large) is measured from its own record: the stages it ran plus its requirement IDs, with at most 20 points for small and 45 for medium. Built-in small is half and large is double the medium hours.

### Change the numbers

Run `aidlc-stage-credits init` to create `aidlc/stage-credits-rates.json` in your project with the built-in table to edit (or write the file yourself). It replaces the built-in table completely for the project (nothing is merged), so list every scope and stage you want a rate for. Anything you leave out falls back to the scope's `default`, then to the `default` scope, then to 0 marked `no rate`. Use `--rates-file <path>` to use another file instead. The example shows the layout; copy the table above as your starting point:

```
{
  "default": {
    "default": 6,
    "stages": { "code-generation": 80, "requirements-analysis": 5 },
    "levels": { "large": { "stages": { "code-generation": 200 } } }
  },
  "complexity": { "small_max": 15, "medium_max": 40 }
}
```

- `stages` sets hours per stage for that scope at medium complexity. `default` is the value for stages you do not list.
- `levels` (`small` or `large`) overrides the hours for that complexity level. `medium` is the scope's own `stages`.
- `complexity` changes the point limits between small, medium and large.
- Numbers must be zero or more. A file that is missing, not valid JSON or misshapen is refused with a message naming the file, scope and stage.

The package README has the full format, the fallback order and the optional `cocomo` and `assistant` entries: [rates file layout](aidlc-stage-credits/README.md).

## COCOMO II baseline (`COCOMO hours`)

`report` also shows `COCOMO hours`, an independent COCOMO II.2000 estimate computed from the lines Kiro wrote. It is for comparison only and does not change the headline or the saved-hours figures. The figure is on the subtotal and TOTAL rows and covers the stages that wrote lines (the others show `n/a`). Formula, defaults, overrides and limits are in the [package README](aidlc-stage-credits/README.md#cocomo-ii-baseline-cocomo-hours).

## Calibrating `COCOMO hours` (since 1.11.0)

The `cocomo` block of the rates file also takes `factor`, `factors` (a number above zero per scope) and `lines` (`"gross"`, the default, or `"net"`, which counts each file once per intent). A factor multiplies `COCOMO hours`; the headline and saved hours do not change. `aidlc-stage-credits calibrate` works out one factor per scope (sum of `manual hours` divided by sum of uncalibrated `COCOMO hours`) and prints it with the lines per hour; it writes nothing unless you add `--yes`, which sets `cocomo.factors` in the rates file in effect and keeps everything else in it. Calibrating makes `COCOMO hours` agree with the rates table on average per scope, and a scope resting on one or two intents gives an unreliable factor. Details: [package README](aidlc-stage-credits/README.md).

## Repository layout

```
aidlc-stage-credits/   the tool: bin/, src/, test/, SKILL.md
aidlc/                 AI-DLC workflow record (decisions, reviews, audit)
.github/workflows/     test.yml (tests on push and PR), release.yml (tagged releases)
OUTCOMES.md            summary of what the AI-DLC run delivered
AGENTS.md              AI-DLC onboarding for agents
```

## Tests

```
cd aidlc-stage-credits
npm test
```

## Releases

Pushing a tag like `v1.0.0` runs the tests, checks that the tag matches the `package.json` version, and, after a reviewer approves the `release` environment, publishes a packed tarball as a GitHub release.

## Limits

The tool depends on Kiro's session file format, which is not a documented interface. Credits outside a stage window show on an "outside a stage" line. More in the [package README](aidlc-stage-credits/README.md#known-limits).

## License

See [LICENSE](LICENSE).

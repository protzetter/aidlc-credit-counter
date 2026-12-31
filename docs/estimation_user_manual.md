# User manual: estimates, adjustments and calibration

This manual explains how `aidlc-stage-credits` (version 1.16.0) works out the hour figures in its report: `manual hours`, `actual hours`, `saved hours`, `adjusted manual hours`, `adjusted saved hours` and `COCOMO hours`. It also covers the commands that change them: `adjust` and `calibrate`.

All figures are estimates. They are indicative only, not a measurement.

## 1. Purpose

Credits are measured exactly (read from Kiro's session records). Hours are not. To say "AI-DLC saved about N hours", the tool needs a guess of what a person would have spent by hand. It gives you three independent guesses, plus the real elapsed time, and lets you tune them.

## 2. The figures at a glance

| Column | Meaning | Source | Changes the headline? |
|---|---|---|---|
| `actual hours` | Hours the stage ran, without waiting for you | Audit log stage windows, minus waiting (see below) | Yes (subtracted) |
| `manual hours` | Hours a person would need by hand | Rate table, by scope, complexity level and stage | Yes |
| `saved hours` | `manual hours` minus `actual hours` | Computed | Yes (it is the headline) |
| `adjusted manual hours` | `manual hours` times a per-stage multiplier | Adjustments file (0.25 to 4.0) | No, shown as `Adjusted:` on the headline |
| `adjusted saved hours` | `adjusted manual hours` minus `actual hours` | Computed | No |
| `COCOMO hours` | COCOMO II effort for the lines Kiro wrote | Lines in Kiro's file writes | No, reference only |

**Waiting is not counted.** The time between the agent stopping and your next message is removed from `actual hours`: the wait at an approval gate, any pause of 15 minutes or more before a message of yours, and any stretch of 3 hours or more with no audit event (for example overnight). Shorter pauses count as work.

Rule of thumb: `manual hours` is the main estimate. `adjusted manual hours` refines it using what the stage actually produced. `COCOMO hours` is a cross-check you can compare against.

## 3. Architecture

```mermaid
flowchart TD
    A[Audit log<br/>STAGE_STARTED / COMPLETED] --> W[Stage windows]
    K[Kiro sessions<br/>messages.jsonl] --> C[Credits per stage]
    K --> L[Lines written per stage]
    W --> C
    W --> ACT[actual hours]
    I[intents.json scope] --> RT
    R[Requirement IDs<br/>traceability.json] --> CX[Complexity level]
    W --> CX
    CX --> RT[Rate table<br/>scope x level x stage]
    RT --> MAN[manual hours]
    MAN --> SAV[saved hours = manual hours - actual hours]
    ACT --> SAV
    ADJ[Adjustments file<br/>multiplier per stage] --> AM[adjusted manual hours = manual hours x multiplier]
    MAN --> AM
    AM --> ASAV[adjusted saved hours = adjusted manual hours - actual hours]
    ACT --> ASAV
    L --> CO[COCOMO hours<br/>per intent, split by lines]
    CO -. factor from calibrate .-> CO
    MAN -. used by calibrate .-> CAL[calibrate]
    CO -. used by calibrate .-> CAL
    CAL --> F[cocomo.factors in rates file]
```

## 4. Step by step: how each figure is computed

### 4.1 `actual hours`

Each stage has one or more windows in the intent's audit log, from `STAGE_STARTED` to `STAGE_COMPLETED` or `STAGE_SKIPPED`. `actual hours` is the total length of those windows, in hours.

- A stage entered more than once is summed over all its windows.
- A window still open ends at the last time in that audit.
- Time between stages is not in any stage. Credits there go on the `outside any stage` line.

### 4.2 Complexity level

The tool measures complexity itself. You never set it by hand.

```
points = number of distinct stages with a window in the audit
         (bootstrap stages workspace-scaffold, workspace-detection, state-init do not count)
       + number of requirement IDs in
         aidlc/spaces/<space>/intents/<intent>/inception/requirements-analysis/traceability.json
```

| Points | Level |
|---|---|
| up to 20 | `small` |
| 21 to 45 | `medium` |
| 46 or more | `large` |

Without that `traceability.json` (missing, unreadable or no IDs), the intent has no level. The report shows `no complexity` beside its name, uses the `medium` hours and says how many intents were affected in the headline.

You can change the limits with a top-level `complexity` object in the rates file (see 5.2).

### 4.3 `manual hours`

For each stage, the tool looks up hours in the rate table using the intent's scope (the `scope` field in `intents.json`; missing means `default`) and its complexity level.

Lookup order for a stage, scope and level:

1. The level's own value for that stage.
2. The level's `default`.
3. The scope's medium value for the stage.
4. The scope's `default`.
5. The `default` scope's value for the stage, then its `default`.
6. 0, marked `no rate`. The headline says so.

The built-in tables cover `poc`, `refactor`, `express` and `default`. At `medium` they are the numbers in the repository README. Built-in `small` is half and `large` is double the medium hours (0 stays 0).

Example: scope `express`, level `large`, stage `code-generation`. Medium is 89.6 hours, so large is 179.2 hours.

### 4.4 `saved hours` and the headline

```
saved hours = manual hours - actual hours        (per stage)
```

Stages sum to the intent subtotal, intents sum to the total. The first line of the report is `Estimated hours saved`. It can be negative.

### 4.5 `adjusted manual hours` and `adjusted saved hours`

```
adjusted manual hours = manual hours x multiplier
adjusted saved hours  = adjusted manual hours - actual hours
```

- A stage with no multiplier has multiplier 1, so the adjusted and plain figures match.
- A multiplier outside 0.25 to 4.0 is limited to that range. A limited row shows `*` after its adjusted hours with a footnote.
- The headline ends with `Adjusted: <n> hours saved (manual <n> hours).`
- `--no-llm-adjust` ignores the adjustments file and uses 1 everywhere (also in `combine`).

Worked example: `code-generation` for an `express` intent at `medium` has `manual hours` 89.6. It ran 2.0 hours. `saved hours` = 87.6. With multiplier 1.5, `adjusted manual hours` = 134.4 and `adjusted saved hours` = 132.4.

### 4.6 `COCOMO hours`

An independent COCOMO II.2000 estimate. It does not feed any other figure.

```
KLOC = lines / 1000
B    = 0.91 + 0.01 x (sum of the 5 scale factors)
PM   = A x KLOC^B x (product of the 17 effort multipliers)
hours = PM x hours per person-month
```

Defaults: `A` = 2.94, all factors nominal (sum 18.97, so `B` = 1.0997), all multipliers 1.00, 152 hours per person-month. Example: 10 KLOC gives about 37 person-months, about 5,600 hours.

- Lines are the lines added in project files Kiro wrote during the stage windows. `aidlc/`, `.kiro/` and `.git/` are excluded. Tests and docs count.
- It is computed once per intent on the total lines, then split to stages by their share of lines. The figure sits on the subtotal and TOTAL rows. Stages with no lines show `n/a`.
- COCOMO was calibrated on projects of about 2 KLOC and up. Treat small numbers as a rough reference.

## 5. Changing the numbers

### 5.1 Where settings live

| File | Purpose | Default location |
|---|---|---|
| Rates file | Hours per scope, stage and level; complexity limits; COCOMO settings; assistant command | `aidlc/stage-credits-rates.json` (or `--rates-file <path>`) |
| Adjustments file | One multiplier per intent and stage | `aidlc/stage-credits-adjustments.json` (or `--adjust-file <path>`) |

Layering: the project rates file replaces the built-in table completely. `--rates-file` replaces the project file and the built-ins. Nothing is merged. A rates file holding only `cocomo`, `complexity` or `assistant` keeps the built-in hours.

### 5.2 Rates file

```json
{
  "express": {
    "default": 3,
    "stages": { "code-generation": 12 },
    "levels": { "large": { "default": 6, "stages": { "code-generation": 30 } } }
  },
  "complexity": { "small_max": 15, "medium_max": 40 },
  "cocomo": {
    "a": 2.94,
    "hours_per_person_month": 152,
    "scale": { "FLEX": "high" },
    "multipliers": { "CPLX": "high" },
    "factors": { "express": 0.32 },
    "lines": "net"
  },
  "assistant": "kiro-cli chat --no-interactive"
}
```

- `stages` and `default` are the scope's `medium` hours. `levels` may hold `small` and/or `large` only.
- Numbers must be zero or more. A bad file stops the run with a message naming the file, scope and stage.
- Ratings are `very_low`, `low`, `nominal`, `high`, `very_high`, `extra_high`. A rating without a published value is refused. The full tables are in the [package README](../aidlc-stage-credits/README.md).

### 5.3 Adjustments with `adjust`

`adjust` asks an assistant program to judge each stage, then writes the multipliers for you.

What happens:

1. It collects evidence per stage: rate-table hours, file names, changed file names with write and line counts, commit hashes. It never sends file contents.
2. It sends a fixed prompt to the assistant on standard input. The prompt asks for one multiplier per stage: 1.0 means the table fits, above 1.0 means larger or harder work, below 1.0 smaller or simpler, range 0.25 to 4.0, plus a short `basis`.
3. It checks the JSON reply. If anything is off (no JSON, unknown intent or stage, multiplier missing or not above 0), nothing is written and the exit code is 1.
4. It writes the adjustments file. Entries for the covered stages are replaced. Everything else, including hand-written entries, is kept.

Stages with `no readable artifact` are not sent and counted as skipped.

Run it in two steps. The first is a safe preview that sends nothing:

```
aidlc-stage-credits adjust --assistant 'kiro-cli chat --no-interactive'
aidlc-stage-credits adjust --assistant 'kiro-cli chat --no-interactive' --yes
aidlc-stage-credits                      # now shows adjusted manual hours and adjusted saved hours
```

| Option | Effect |
|---|---|
| `--intent <name>` (repeatable) | Adjust named intents. Default: the active intent. |
| `--all` | Every intent of the space. |
| `--assistant <command>` | Program to run, split on spaces, no shell. Else the `assistant` entry of the rates file. No default. |
| `--timeout <seconds>` | Default 300. |
| `--yes` | Required to run the assistant and write. |

You can also write the file by hand. Use `artifacts` to see the evidence per stage:

```json
{
  "format_version": 1,
  "intents": {
    "261205-my-intent": {
      "code-generation": { "multiplier": 1.5, "basis": ["larger than a typical build"] }
    }
  }
}
```

### 5.4 Calibrating `COCOMO hours` with `calibrate`

`calibrate` makes `COCOMO hours` agree on average with your `manual hours`, per scope.

```
factor(scope) = sum of manual hours / sum of uncalibrated COCOMO hours
```

It counts only intents of that scope that have lines and a `manual hours` above 0. It always works from uncalibrated figures, so rerunning gives the same result and nothing compounds.

```
aidlc-stage-credits calibrate           # shows factors, writes nothing
aidlc-stage-credits calibrate --yes     # writes cocomo.factors into the rates file
```

The output has one row per scope: intents used, lines, `manual hours`, uncalibrated `COCOMO hours`, factor, lines per hour. A scope with one or two intents is marked unreliable.

Example: manual total 100 hours, uncalibrated COCOMO 312.5 hours gives factor 0.320.

Also available in the `cocomo` block:

- `factor`: one factor for every scope not named in `factors`.
- `lines`: `gross` (default, every line added by every write) or `net` (each file counted once per intent, last whole write plus later additions, edits count added minus removed).

Calibration only scales `COCOMO hours`. The headline, `saved hours` and `adjusted saved hours` do not change. Note that after calibration `COCOMO hours` is no longer independent of the rate table.

### 5.5 The explanation block and the hours table in effect

`report` and `combine` (text and `--html` pages) and the dashboard end with the block "How the hours are worked out". It has five parts, in this order:

1. **What each figure means**: for each hours figure a one-sentence definition, the formula and a worked example from the first intent of your report (its first stage with manual hours above 0 and an actual time), then what `no rate`, `no complexity`, `*` and `n/a` mean.
2. **Settings in effect**: where the hours table comes from, the complexity limits, the COCOMO settings and the adjustments, each with how to change it.
3. **The hours table in effect**: one table for each scope in the run, one row per stage, with the small, medium and large hours. The levels the intents use are marked `(used)`; a figure taken from a default is marked `^`. A scope without its own entry shows the `default` scope's table and says so. In `combine` the table is computed from the rates of the machine running `combine`, because exports hold no manual hours, so it can differ from the table of the person who exported.
4. **How to change the hours table**: the steps below.
5. **Inputs per intent** (and person, in `combine`): scope, points, level, lines and the COCOMO figure.

To change the hours table:

1. Create or edit `aidlc/stage-credits-rates.json` in the project root, or pass `--rates-file <path>` (accepted by `report`, `export`, `combine`, `dashboard`, `adjust` and `calibrate`); the option replaces the project file for that run.
2. The file replaces the built-in table completely; nothing is merged. A stage not listed in a scope falls back to the scope's `default` hours, then to the `default` scope. Numbers must be zero or more; a bad file is refused with a message naming the file, scope and stage.
3. Start by copying the rows of the printed table (the built-in table has 33 stages in 4 scopes) and edit the numbers. A `levels` entry holds the `small` or `large` values.
4. Run the same command again and read `manual hours` and the table in the block to see the effect.
5. `calibrate --yes` changes only the COCOMO factors (`cocomo.factors`), never the hours table.

## 6. Typical workflow

1. Run `aidlc-stage-credits` and read the headline and the "How the hours are worked out" block at the end. It lists the settings in effect and the inputs per intent.
2. If the hours per stage look wrong for your team, edit the rates file (5.2).
3. Run `aidlc-stage-credits artifacts` to see what each stage produced.
4. Run `adjust` (preview, then `--yes`) to refine per stage.
5. Optionally run `calibrate --yes` so `COCOMO hours` is comparable.
6. Share: `export` writes your figures, `combine` merges several people's exports into a team report.

### 6.1 Seeing the figures in the dashboard

`aidlc-stage-credits dashboard <file.html>` shows the same figures in one offline page: no new calculation is done. The header shows the credits used and `saved hours` for all intents (the line under it also names `adjusted saved hours` when the adjustments change it). Each intent card shows its credits and `saved hours`. The detail view of an intent lists per stage `actual hours`, `manual hours`, `saved hours`, `adjusted manual hours` and `COCOMO hours`, with the marks `no rate` (no hours rate, so `manual hours` is 0) and `limited` (the multiplier was limited to 0.25 to 4.0), and ends with the same "How the hours are worked out" block as the report.

The progress bar is not an hours figure. It counts stages: stages done divided by stages planned, read from each intent's `aidlc-state.md` (stages marked `SKIP` and the three bootstrap stages do not count). It says nothing about how long the remaining stages will take.

## 7. Usage in teams (`export` and `combine`)

- `export` stores per stage the credits, elapsed hours, multiplier and `cocomo_hours`. It does not store manual hours.
- `combine` recomputes `manual hours` from the rates in effect on the machine running it, using the scope and level stored in each export. It multiplies by each exported multiplier. It never recomputes `COCOMO hours`, so `--rates-file` on `combine` does not change it.
- Older exports: v2 or v3 without a level use medium hours and show `no complexity`. v1 has no hours and is left out of the hour figures.

## 8. Integration points

- Kiro sessions: `~/.kiro/sessions/<workspace-id>/<session-id>/` (`session.json`, `messages.jsonl`, `sub-executions/*.jsonl`)
- AI-DLC audit: `aidlc/spaces/<space>/intents/<intent>/audit/*.md`
- Intent metadata: `intents.json` (scope), `traceability.json` (requirement IDs)
- Intent progress for the dashboard: `aidlc-state.md` of each intent (stage checkboxes)
- `git log`, read-only, used by `artifacts` and `adjust`
- The assistant program, only for `adjust --yes`

## 9. Testing and verification

- Run `aidlc-stage-credits` and check the "How the hours are worked out" block: the level, points and settings should match what you expect.
- Check a single stage by hand: `saved hours` = `manual hours` - `actual hours`; `adjusted manual hours` = `manual hours` x multiplier.
- `calibrate` without `--yes` is a safe dry run.
- Package tests: `cd aidlc-stage-credits && npm test`.

## 10. Known limits

- Rate-table hours are starting points, not measurements. Replace them with your team's.
- Complexity depends on `traceability.json`. Without it you get medium hours.
- `COCOMO hours` is unreliable for small line counts, and `calibrate` is unreliable with few intents per scope.
- Multipliers come from an assistant's judgment of file names and counts, not content.
- Figures depend on Kiro's session file format, which is not a documented interface.

See also the [package README](../aidlc-stage-credits/README.md) for the full option list, export format and exit codes.

## Value of the saved hours and credit cost (dashboard)

The dashboard shows two money boxes next to the hours saved. Set the amounts in the rates file (`aidlc/stage-credits-rates.json`):

```json
{ "money": { "hourly_rate": 100, "credit_cost": 0.02, "currency": "USD" } }
```

- **Value of hours saved** is the estimated hours saved times `hourly_rate`, the cost of one hour of manual work. Its note also shows the value after the Kiro credit cost. Without an `hourly_rate` the box reads "not set".
- **Kiro credit cost** is the Kiro credits used times `credit_cost`. The default is `0.02` US dollars, the Kiro Power plan rate (200 US dollars for 10,000 credits a month). Extra credits beyond a plan's allowance cost 0.04 US dollars each, so set `credit_cost` to `0.04` if you pay overage. Check [kiro.dev/pricing](https://kiro.dev/pricing/) for current prices.
- `currency` is a three-letter code and defaults to `USD`. The credit cost default assumes US dollars.

The credit cost is an assumption: it spreads the plan price over its credits and does not read your invoice. A file that holds only `money` keeps the built-in hours table in effect.

To create the rates file with the built-in values to edit, run `aidlc-stage-credits init` (add `--hourly-rate 100` to set the hourly rate at once). It keeps an existing file unless you add `--force`.

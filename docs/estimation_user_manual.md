# User manual: estimates, adjustments and calibration

This manual explains how `aidlc-stage-credits` (version 1.12.0) works out the hour figures in its report: `manual h`, `actual h`, `saved h`, `adj manual h`, `adj saved h` and `cocomo h`. It also covers the commands that change them: `adjust` and `calibrate`.

All figures are estimates. They are indicative only, not a measurement.

## 1. Purpose

Credits are measured exactly (read from Kiro's session records). Hours are not. To say "AI-DLC saved about N hours", the tool needs a guess of what a person would have spent by hand. It gives you three independent guesses, plus the real elapsed time, and lets you tune them.

## 2. The figures at a glance

| Column | Meaning | Source | Changes the headline? |
|---|---|---|---|
| `actual h` | Real elapsed hours of the stage | Audit log stage windows (wall clock) | Yes (subtracted) |
| `manual h` | Hours a person would need by hand | Rate table, by scope, complexity level and stage | Yes |
| `saved h` | `manual h` minus `actual h` | Computed | Yes (it is the headline) |
| `adj manual h` | `manual h` times a per-stage multiplier | Adjustments file (0.25 to 4.0) | No, shown as `Adjusted:` on the headline |
| `adj saved h` | `adj manual h` minus `actual h` | Computed | No |
| `cocomo h` | COCOMO II effort for the lines Kiro wrote | Lines in Kiro's file writes | No, reference only |

Rule of thumb: `manual h` is the main estimate. `adj manual h` refines it using what the stage actually produced. `cocomo h` is a cross-check you can compare against.

## 3. Architecture

```mermaid
flowchart TD
    A[Audit log<br/>STAGE_STARTED / COMPLETED] --> W[Stage windows]
    K[Kiro sessions<br/>messages.jsonl] --> C[Credits per stage]
    K --> L[Lines written per stage]
    W --> C
    W --> ACT[actual h]
    I[intents.json scope] --> RT
    R[Requirement IDs<br/>traceability.json] --> CX[Complexity level]
    W --> CX
    CX --> RT[Rate table<br/>scope x level x stage]
    RT --> MAN[manual h]
    MAN --> SAV[saved h = manual - actual]
    ACT --> SAV
    ADJ[Adjustments file<br/>multiplier per stage] --> AM[adj manual h = manual x multiplier]
    MAN --> AM
    AM --> ASAV[adj saved h = adj manual - actual]
    ACT --> ASAV
    L --> CO[cocomo h<br/>per intent, split by lines]
    CO -. factor from calibrate .-> CO
    MAN -. used by calibrate .-> CAL[calibrate]
    CO -. used by calibrate .-> CAL
    CAL --> F[cocomo.factors in rates file]
```

## 4. Step by step: how each figure is computed

### 4.1 `actual h`

Each stage has one or more windows in the intent's audit log, from `STAGE_STARTED` to `STAGE_COMPLETED` or `STAGE_SKIPPED`. `actual h` is the total length of those windows, in hours.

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

### 4.3 `manual h`

For each stage, the tool looks up hours in the rate table using the intent's scope (the `scope` field in `intents.json`; missing means `default`) and its complexity level.

Lookup order for a stage, scope and level:

1. The level's own value for that stage.
2. The level's `default`.
3. The scope's medium value for the stage.
4. The scope's `default`.
5. The `default` scope's value for the stage, then its `default`.
6. 0, marked `no rate`. The headline says so.

The built-in tables cover `poc`, `refactor`, `express` and `default`. At `medium` they are the numbers in the repository README. Built-in `small` is half and `large` is double the medium hours (0 stays 0).

Example: scope `express`, level `large`, stage `code-generation`. Medium is 89.6 h, so large is 179.2 h.

### 4.4 `saved h` and the headline

```
saved h = manual h - actual h        (per stage)
```

Stages sum to the intent subtotal, intents sum to the total. The first line of the report is `Estimated hours saved`. It can be negative.

### 4.5 `adj manual h` and `adj saved h`

```
adj manual h = manual h x multiplier
adj saved h  = adj manual h - actual h
```

- A stage with no multiplier has multiplier 1, so the adjusted and plain figures match.
- A multiplier outside 0.25 to 4.0 is limited to that range. A limited row shows `*` after its adjusted hours with a footnote.
- The headline ends with `Adjusted: <h> h saved (manual <h> h).`
- `--no-llm-adjust` ignores the adjustments file and uses 1 everywhere (also in `combine`).

Worked example: `code-generation` for an `express` intent at `medium` has `manual h` 89.6. It ran 2.0 h. `saved h` = 87.6. With multiplier 1.5, `adj manual h` = 134.4 and `adj saved h` = 132.4.

### 4.6 `cocomo h`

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
aidlc-stage-credits                      # now shows adj manual h and adj saved h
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

### 5.4 Calibrating `cocomo h` with `calibrate`

`calibrate` makes `cocomo h` agree on average with your `manual h`, per scope.

```
factor(scope) = sum of manual h / sum of uncalibrated cocomo h
```

It counts only intents of that scope that have lines and a `manual h` above 0. It always works from uncalibrated figures, so rerunning gives the same result and nothing compounds.

```
aidlc-stage-credits calibrate           # shows factors, writes nothing
aidlc-stage-credits calibrate --yes     # writes cocomo.factors into the rates file
```

The output has one row per scope: intents used, lines, `manual h`, uncalibrated `cocomo h`, factor, lines per hour. A scope with one or two intents is marked unreliable.

Example: manual total 100 h, uncalibrated COCOMO 312.5 h gives factor 0.320.

Also available in the `cocomo` block:

- `factor`: one factor for every scope not named in `factors`.
- `lines`: `gross` (default, every line added by every write) or `net` (each file counted once per intent, last whole write plus later additions, edits count added minus removed).

Calibration only scales `cocomo h`. The headline, `saved h` and `adj saved h` do not change. Note that after calibration `cocomo h` is no longer independent of the rate table.

## 6. Typical workflow

1. Run `aidlc-stage-credits` and read the headline and the "How the hours are worked out" block at the end. It lists the settings in effect and the inputs per intent.
2. If the hours per stage look wrong for your team, edit the rates file (5.2).
3. Run `aidlc-stage-credits artifacts` to see what each stage produced.
4. Run `adjust` (preview, then `--yes`) to refine per stage.
5. Optionally run `calibrate --yes` so `cocomo h` is comparable.
6. Share: `export` writes your figures, `combine` merges several people's exports into a team report.

### 6.1 Seeing the figures in the dashboard

`aidlc-stage-credits dashboard <file.html>` shows the same figures in one offline page: no new calculation is done. The header shows the credits used and `saved h` for all intents (the line under it also names `adj saved h` when the adjustments change it). Each intent card shows its credits and `saved h`. The detail view of an intent lists per stage `actual h`, `manual h`, `saved h`, `adj manual h` and `cocomo h`, with the marks `no rate` (no hours rate, so `manual h` is 0) and `limited` (the multiplier was limited to 0.25 to 4.0), and ends with the same "How the hours are worked out" block as the report.

The progress bar is not an hours figure. It counts stages: stages done divided by stages planned, read from each intent's `aidlc-state.md` (stages marked `SKIP` and the three bootstrap stages do not count). It says nothing about how long the remaining stages will take.

## 7. Usage in teams (`export` and `combine`)

- `export` stores per stage the credits, elapsed hours, multiplier and `cocomo_hours`. It does not store manual hours.
- `combine` recomputes `manual h` from the rates in effect on the machine running it, using the scope and level stored in each export. It multiplies by each exported multiplier. It never recomputes `cocomo h`, so `--rates-file` on `combine` does not change it.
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
- Check a single stage by hand: `saved h` = `manual h` - `actual h`; `adj manual h` = `manual h` x multiplier.
- `calibrate` without `--yes` is a safe dry run.
- Package tests: `cd aidlc-stage-credits && npm test`.

## 10. Known limits

- Rate-table hours are starting points, not measurements. Replace them with your team's.
- Complexity depends on `traceability.json`. Without it you get medium hours.
- `cocomo h` is unreliable for small line counts, and `calibrate` is unreliable with few intents per scope.
- Multipliers come from an assistant's judgment of file names and counts, not content.
- Figures depend on Kiro's session file format, which is not a documented interface.

See also the [package README](../aidlc-stage-credits/README.md) for the full option list, export format and exit codes.

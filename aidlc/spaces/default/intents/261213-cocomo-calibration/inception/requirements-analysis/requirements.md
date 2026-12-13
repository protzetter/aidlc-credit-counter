# Requirements: calibrate the COCOMO estimate

## Intent Analysis

`cocomo h` uses the published COCOMO II settings. These describe a traditional human team, so on this project the figure is about three times the manual estimate: 5,098 h against 1,625 h. The person wants COCOMO calibrated so that it equals the estimated manual hours.

From the answers:
- **Q1 C, method:** COCOMO keeps its formula. A new `calibrate` command fits a correction factor, and the person can also set the factor by hand. The report also shows the resulting lines per hour.
- **Q2 B, target:** the factor is fitted against `manual h`.
- **Q3 C, line count:** a setting chooses `gross` lines (today's count, the default) or `net` lines (a rewrite does not count twice).
- **Q4 C, breadth:** one factor per scope, each learned from the intents of that scope.

Type: new command and settings in an existing package (brownfield), in `aidlc-stage-credits/`. Complexity: standard.

## Functional Requirements

### FR1 The correction factor in the rates file
- FR1.1 The `cocomo` block of the rates file accepts two new optional keys:
  - `factor`: one number above zero for every scope;
  - `factors`: an object from scope name to a number above zero.
- FR1.2 For an intent, the factor in effect is `factors[<intent scope>]`, else `factor`, else 1.
- FR1.3 Every COCOMO figure is multiplied by the factor in effect for the intent's scope: the intent figure before it is shared over the stages, each stage share, the subtotal and TOTAL rows, the export's `cocomo_hours`, and the HTML charts. With no `factor` and no `factors` the figures are byte-identical to 1.10.0.
- FR1.4 A `factor` or a `factors` value that is not a number above zero, or a `factors` that is not an object, is refused like the other `cocomo` errors. The message names the file and the field, for example `Rates file r.json: cocomo.factors.express must be a number above zero.`. The command exits 1 and prints no figures.
- FR1.5 Layering is unchanged: the `cocomo` block is taken whole from the file in effect, and blocks are never merged.

### FR2 The line count setting
- FR2.1 The `cocomo` block accepts `lines`: `"gross"` (the default, today's count) or `"net"`. Any other value is refused like FR1.4.
- FR2.2 `gross` is today's rule, unchanged: the lines added by every write in the stage's windows.
- FR2.3 `net` counts each file once per intent:
  - For a file whole-written (`fs_write`) more than once in the intent, only its last whole write counts, plus the lines added after it.
  - An edit (`str_replace`) counts its added lines minus its removed lines, and a file's total is never below 0.
  - Appends (`fs_append`) count their lines.
  - A file's net lines belong to the stage of its last write in the intent.
- FR2.4 The excluded folders (`aidlc/`, `.kiro/`, `.git/`) and the project boundary are the same for both settings.

### FR3 The `calibrate` command
- FR3.1 `aidlc-stage-credits calibrate [--rates-file <path>] [--yes]` works out one factor per scope from the intents of the active space:
  - factor = the sum of `manual h` ÷ the sum of uncalibrated `cocomo h`, over the intents of that scope that have lines;
  - `manual h` is the figure the report shows: per scope and complexity level, without adjustments;
  - "uncalibrated" means with the factor 1, so a rerun gives the same factor and does not compound;
  - the line setting in effect (FR2) is used.
- FR3.2 It prints one row per scope that has such intents:
  - the scope;
  - the number of intents used;
  - their lines;
  - their `manual h`;
  - their uncalibrated `cocomo h`;
  - the factor, to three decimals;
  - the resulting lines per hour, lines ÷ (cocomo h × factor).

  It then prints the intents used, by scope. A scope based on one or two intents is marked as resting on few intents.
- FR3.3 Without `--yes` it writes nothing and ends with a line saying what it would write and where.
- FR3.4 With `--yes` it writes the factors into the `cocomo` block of the rates file in effect: `--rates-file`, else the project's `aidlc/stage-credits-rates.json`, created when absent.
  - It sets `cocomo.factors` to the computed values.
  - Scopes with no intents keep any hand-set value already there.
  - Every other key in the file (scopes, levels, `complexity`, `assistant`, the rest of `cocomo`) is kept.
  - The write goes through a temporary file and a rename, so a failure leaves the old file whole.
  - The command prints the path written.
- FR3.5 With no intent that has both lines and `manual h` above zero, it prints that nothing can be calibrated, writes nothing and exits 1.
- FR3.6 A bad rates file, no project, no Kiro data or no intents fail with the same messages and exit codes as `report`.
- FR3.7 `calibrate` starts no program and reads nothing outside what `report` reads.

### FR4 Showing the calibration
- FR4.1 The table keeps its layout. `cocomo h` shows the calibrated figure.
- FR4.2 The explanation block of 1.10.0, for `report`:
  - The COCOMO settings line adds the line setting (`gross` or `net`).
  - It adds one line with the factor per scope in effect, or `factor 1 (not calibrated)`.
  - The `cocomo h` definition adds: "multiplied by the scope's calibration factor".
  - Each per-intent line adds the factor used and the resulting lines per hour, for example `cocomo: 101.02 h (factor 0.320, 7.2 lines/h)`. An intent without lines shows `n/a` as today.
- FR4.3 `combine` shows the exported figures as their authors computed them. Its block says these figures may be calibrated differently per person.
- FR4.4 The headline and the hours-saved figures are unchanged. COCOMO stays out of them.

### FR5 Documentation and version
- FR5.1 The package `README.md`, `SKILL.md` and the root `README.md` shall describe:
  - `factor`, `factors` and `lines`;
  - the `calibrate` command, its output and `--yes`;
  - that calibrating to manual hours makes COCOMO agree with the rates table on average per scope;
  - that a scope resting on few intents gives an unreliable factor.
- FR5.2 `SKILL.md` shall tell Kiro never to run `calibrate --yes` unless the person asks for it.
- FR5.3 The package version shall be raised.

## Non-Functional Requirements

- NFR1 Compatibility: without `factor`, `factors` and `lines`, every output and file is byte-identical to 1.10.0. Existing rates files stay valid.
- NFR2 Determinism: the same input gives the same factors, output and file.
- NFR3 Verifiability: each requirement FR1 to FR5 has at least one automated test that fails when it is broken. The existing tests stay green.
- NFR4 Zero runtime dependencies, Node 22 or later.
- NFR5 Safety: `calibrate` writes only with `--yes`, and only the rates file in effect.

## Constraints

- The COCOMO formula, its published tables and its defaults stay as they are (Q1 C).
- No change to how manual hours, actual hours or hours saved are worked out.

## Assumptions

- A1 [Q4] Every intent of the space that has lines counts, including one still in progress. The preview lists the intents used, so the person can see this. Leaving intents out is out of scope.
- A2 [Q2] The fit is the ratio of the sums, so the scope's COCOMO total equals its manual total. Single intents can stay above or below their manual figure.
- A3 [Q3] `net` is worked out from the writes the tool already reads (no git, no file content from before the intent). For a file that existed before the intent and was edited, `net` counts the edits' added minus removed lines.
- A4 `calibrate` always fits from uncalibrated figures, so hand-set factors do not affect the result. `--yes` replaces only the computed scopes.
- A5 The version goes to 1.11.0. The person confirms at approval.

## Out of Scope

- Fitting `A`, the exponent or the ratings themselves, fitting against `actual h`, and per-intent factors.
- Changing the export format: exports keep `cocomo_hours` as computed.
- A preset of ratings.

## Open Questions

- None blocking. A1, A3 and A5 need the person's confirmation at approval.

## Sources

- [desc] Initial description: i want to be able to calibrate cocomo estimations.
- [Q1] C: the `calibrate` command fits a factor, and it can also be set by hand. The person asked about lines per hour; the factor approach was kept, with lines per hour shown in the report.
- [Q2] B: fit against `manual h`. In the person's words: "result should be that cocomo equals estimated manual hours".
- [Q3] C: a `gross` or `net` line setting, `gross` by default.
- [Q4] C: one factor per scope.
- Code scan: `inception/reverse-engineering/developer-scan.md` and the code knowledge base `aidlc/spaces/default/codekb/aidlc-credit-counter/`.
- [assumption] A1 to A5 above.

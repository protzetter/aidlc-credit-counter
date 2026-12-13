# Requirements Analysis Questions

Intent: "i want to be able to calibrate cocomo estimations"

Context from the code scan (`inception/reverse-engineering/developer-scan.md`) and the earlier explanation:

- **What drives the COCOMO figure today:** `cocomo h = A × KLOC^B × EM × hours per person-month`, worked out once per intent and then shared over its stages by lines.
- **The only settings that can change today**, in the `cocomo` block of the rates file:
  - `a` (default 2.94);
  - `hours_per_person_month` (default 152);
  - a rating for each of the 5 scale factors and the 17 effort multipliers.
- **Fixed in the code:** the exponent base (0.91), the published factor values and the line count.
- **What the line count does:** it adds the lines of every file write. A full-file rewrite counts the whole file again, tests and docs count, and removed lines are ignored.
- **The figures on this project:**

  | Figure | Total |
  |---|---|
  | COCOMO | 5,098 h |
  | Manual estimate | 1,625 h |
  | Actual (wall-clock, idle time included) | 252 h |

- **Data the tool already has per intent and stage:** `actual h`, `manual h`, `adj manual h`, credits, lines and the COCOMO share.
- **An existing pattern:** the `adjust` command already writes a settings file. It shows a preview first and writes only with `--yes`.

## Q1. What should "calibrate" mean?

A. Easier manual tuning: one simple `factor` in the `cocomo` block that scales every COCOMO figure (for example 0.3), plus a guide in the README on which ratings to change for an AI-assisted team
B. Automatic calibration: a new `calibrate` command that fits the COCOMO constant `A` to past intents of this project, shows the result, and writes it to the rates file only with `--yes`
C. Both A and B: the command fits the `factor`, and you can also set it by hand
D. A ready-made "AI-assisted" preset of ratings you can switch on (for example `"preset": "ai-assisted"`), with the values documented
X. Other (please specify)

[Answer]: C (confirmed after the lines-per-hour discussion: COCOMO keeps its formula, `calibrate` fits a correction factor to the manual hours, and the report also shows the resulting lines per hour)

## Q2. Calibrate against what?

(Only matters if Q1 includes automatic calibration.)

A. `actual h`: COCOMO then estimates the elapsed time it really took here (wall-clock, idle time included, so noisy)
B. `manual h`: COCOMO is brought in line with the hand-made estimates of the rates table
C. `adj manual h`: the manual hours after the content-based multipliers
D. A target the person gives, for example "COCOMO should be 2 × actual"
X. Other (please specify)

[Answer]: B (the person: "result should be that cocomo equals estimated manual hours")

## Q3. The line count

A. Keep it as it is (every write counts); calibration absorbs the inflation
B. Count net lines instead: for each file, only the lines that differ between its first and its last version in the intent (rewrites no longer count twice)
C. Offer both: a setting in the `cocomo` block chooses `gross` (today) or `net`; the default stays `gross` so today's figures do not change
D. Also leave out tests and docs (files under `test/`, `docs/`, and `*.md`), in addition to A, B or C
X. Other (please specify)

[Answer]: C

## Q4. Which intents are used to calibrate, and how widely does it apply?

(Only matters if Q1 includes automatic calibration.)

A. All intents of the project that have lines and the chosen target figure; one value for the whole project
B. The intents named with `--intent` (default all); one value for the whole project
C. One value per scope (express, poc and so on), from the intents of that scope
X. Other (please specify)

[Answer]: C

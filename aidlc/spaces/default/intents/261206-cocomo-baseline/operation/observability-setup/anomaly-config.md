# Anomaly Detection Configuration

No CloudWatch anomaly detection: there are no metrics. Thresholds for reading `gh run list` by eye:

- a `test` run over 2 minutes (it takes about 12 to 17 s now);
- a `release` run over 5 minutes (it takes about 22 s now);
- a `release` run that finishes without any approval wait, if a required reviewer is set on the `release` environment.

For `cocomo h`, read the report by eye:

- a figure on a stage that wrote no code (for example `deployment-execution`): lines were written in its window, often documentation or a window left open for days;
- a figure of thousands of hours for an intent that wrote a few hundred lines: check `artifacts` for whole-file rewrites;
- all stages `n/a` for an intent that did write code: no Kiro session was found for the project;
- the intent figure much larger than the sum of what you would estimate by hand: COCOMO II models a whole project's effort and is calibrated for about 2 KLOC and up.

Nothing is automated.

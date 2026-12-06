# Anomaly Detection Configuration

No CloudWatch anomaly detection: there are no metrics. Thresholds for reading `gh run list` by eye:

- a `test` run over 2 minutes (it takes about 10 s now);
- a `release` run over 5 minutes (it takes about 33 s now);
- a `release` run that finishes without any approval wait, if a required reviewer is set on the `release` environment.

For `adjust`, read the result lines by eye:

- many stages `limited` (the assistant keeps going outside 0.25 to 4.0);
- every stage given the same multiplier (the assistant is not looking at the evidence);
- a multiplier far from 1 for a stage with few files and no changed files.

Nothing is automated.

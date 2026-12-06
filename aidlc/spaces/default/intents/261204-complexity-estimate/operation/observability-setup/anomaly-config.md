# Anomaly Detection Configuration

No CloudWatch anomaly detection: there are no metrics. The one signal that can drift is the pipeline run duration. A person reading `gh run list` can treat these as anomalies:

- a `test` run over 2 minutes (it takes about 11 s now);
- a `release` run over 5 minutes (it takes about 25 s now);
- a `release` run that finishes without any approval wait, if a required reviewer is set on the `release` environment.

Nothing is automated; the thresholds are for reading by eye.

# Anomaly Detection Configuration

No CloudWatch anomaly detection: there are no metrics. Thresholds for reading `gh run list` by eye:

- a `test` run over 2 minutes (it takes about 10 s now);
- a `release` run over 5 minutes (it takes about 22 s now);
- a `release` run that finishes without any approval wait, if a required reviewer is set on the `release` environment.

For `--html`, read the page by eye:

- a page that is much larger than expected for one intent: the report includes every intent unless `--intent` narrows it (about 30 KB for all intents on this project, a few KB for one);
- a page that holds a `<script`, `<link`, `<img` or `http` reference: it should never, report it as a defect;
- figures that differ from the text output of the same run: the page is built from the same data, so any difference is a defect.

Nothing is automated.

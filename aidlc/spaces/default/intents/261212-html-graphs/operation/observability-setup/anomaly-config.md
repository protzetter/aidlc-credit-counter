# Anomaly Configuration

No automated anomaly detection, because the tool collects no telemetry. These manual checks cover what can drift:

| Anomaly | How to spot it | Threshold |
|---------|----------------|-----------|
| `test` run time grows | `gh run list --workflow test --limit 20` | more than double the usual 11 to 15 s |
| `release` run time grows | `gh run list --workflow release --limit 10` | more than 2 minutes (27 s for `v1.9.0`) |
| Page gets slow or large | `time aidlc-stage-credits --html <file>` and the file size | over 1 s, or over a few hundred kB (NFR6) |
| A chart disagrees with the text | the browser check in `alarms.md` | any difference |

## Sources

- `test-results.md` and `build-and-test-summary.md` from Build and Test (the measured 0.23 s and 118 kB, and the open browser check)
- `deployment-log.md` and `health-check-report.md` from Deployment Execution (the run times)

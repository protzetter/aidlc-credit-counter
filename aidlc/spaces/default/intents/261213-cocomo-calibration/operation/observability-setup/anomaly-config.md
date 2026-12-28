# Anomaly Configuration

No automated anomaly detection, because the tool collects no telemetry. These manual checks cover what can drift:

| Anomaly | How to spot it | Threshold |
|---------|----------------|-----------|
| `test` run time grows | `gh run list --workflow test --limit 20` | more than double the usual 10 to 21 s |
| `release` run time grows | `gh run list --workflow release --limit 10` | more than 2 minutes (26 s for `v1.11.0`) |
| A factor drifts | compare the `calibrate` preview with the factors in the rates file | more than about 20% |
| A thin scope | the preview marks it | fewer than 3 intents |
| A factor on the wrong side of 1 | the preview's factor column | above 1 (COCOMO below manual), as bugfix today |
| Gross and net disagree strongly | run the preview with `"lines": "net"` in a scratch copy of the rates file | line totals more than 30% apart; on 2026-12-13 express was 15% and bugfix 47% |

## Sources

- `test-results.md` and `build-and-test-summary.md` from Build and Test (the factors, gross against net, the thin scopes)
- `deployment-log.md` and `health-check-report.md` from Deployment Execution (the release run times, the rates file change)

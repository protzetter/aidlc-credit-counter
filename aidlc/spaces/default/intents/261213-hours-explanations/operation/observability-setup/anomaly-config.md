# Anomaly Configuration

No automated anomaly detection, because the tool collects no telemetry. These manual checks cover what can drift:

| Anomaly | How to spot it | Threshold |
|---------|----------------|-----------|
| `test` run time grows | `gh run list --workflow test --limit 20` | more than double the usual 11 to 21 s |
| `release` run time grows | `gh run list --workflow release --limit 10` | more than 2 minutes (27 s for `v1.10.0`) |
| The explanation grows long | count the block's lines | more than about 25 plus one per intent (NFR5) |
| A COCOMO figure disagrees with its subtotal | the check in `alarms.md` | any difference beyond rounding |
| An intent's lines jump without new code | compare "lines" between two runs | a large rise with no new commits; check which files were written in the Kiro sessions |

## Sources

- `test-results.md` and `build-and-test-summary.md` from Build and Test (block length, the COCOMO agreement, run times)
- `deployment-log.md` and `health-check-report.md` from Deployment Execution (the release run times)

# Log Queries

No CloudWatch Logs Insights: the tool writes no logs. It prints its report or messages to the terminal, with warnings and errors on standard error and a non-zero exit code. Pipeline logs live in GitHub Actions and are read with `gh`.

| Question | Query |
|----------|-------|
| Why did the last failed run fail? | `gh run view --log-failed $(gh run list --status failure --limit 1 --json databaseId --jq '.[0].databaseId')` |
| How often does `test` fail on main? | `gh run list --workflow test --branch main --limit 100 --json conclusion --jq 'map(select(.conclusion=="failure")) \| length'` |
| Which tags have no release? | compare `git tag` with `gh release list` |
| How long did the last release take? | `gh run list --workflow release --limit 1 --json startedAt,updatedAt` |
| What would `adjust` send, without sending it? | `aidlc-stage-credits adjust --assistant '<command>'` (no `--yes`): lists the intents, stages, file and commit counts and the command, and starts nothing |
| What did the last `adjust --yes` change? | `git diff aidlc/stage-credits-adjustments.json` (or compare with the earlier copy): the file holds each stage's multiplier and a `basis` line |
| Is the assistant itself working? | run the same command by hand with a short prompt on standard input and read its own output and exit code |

Retention: GitHub keeps run logs for 90 days by default; no other retention rule applies.

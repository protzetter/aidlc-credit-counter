# Log Queries

No CloudWatch Logs Insights: the tool writes no logs, only its report to the terminal, and shows warnings and errors on standard error with a non-zero exit code. Pipeline logs live in GitHub Actions and are read with the `gh` command.

| Question | Query |
|----------|-------|
| Why did the last failed run fail? | `gh run view --log-failed $(gh run list --status failure --limit 1 --json databaseId --jq '.[0].databaseId')` |
| How often does `test` fail on main? | `gh run list --workflow test --branch main --limit 100 --json conclusion --jq 'map(select(.conclusion=="failure")) \| length'` |
| Which tags have no release? | compare `git tag` with `gh release list` |
| How long did the last release take? | `gh run list --workflow release --limit 1 --json startedAt,updatedAt` |

Retention: GitHub keeps run logs for 90 days by default; no other retention rule applies.

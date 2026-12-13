# Log Queries

The tool writes no log, and the page sends nothing anywhere. The only logs are the GitHub Actions run logs.

| Question | Command |
|----------|---------|
| Why did the last test run on main fail? | `gh run view $(gh run list --workflow test --branch main --limit 1 --json databaseId --jq '.[0].databaseId') --log-failed` |
| Why did a release fail? | `gh run list --workflow release --limit 5`, then `gh run view <id> --log-failed` |
| Which step of a release took longest? | `gh run view <id>` (lists each step with its time) |
| Did the tag equal the package version? | `gh run view <id> --log`, and look for the version-check step |

For the page, the text report is the reference. Run `aidlc-stage-credits` without `--html` and compare its figures with the chart labels and hover text.

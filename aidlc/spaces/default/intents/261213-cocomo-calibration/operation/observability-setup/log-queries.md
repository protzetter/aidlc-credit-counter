# Log Queries

The tool writes no log. The only logs are the GitHub Actions run logs.

| Question | Command |
|----------|---------|
| Why did the last test run on main fail? | `gh run view $(gh run list --workflow test --branch main --limit 1 --json databaseId --jq '.[0].databaseId') --log-failed` |
| Why did a release fail? | `gh run list --workflow release --limit 5`, then `gh run view <id> --log-failed` |
| Did the tag equal the package version? | `gh run view <id> --log`, and look for the version-check step |

For the calibration, the history lives in git:

| Question | Command |
|----------|---------|
| When were the factors last changed, and to what? | `git log -p -- aidlc/stage-credits-rates.json` |
| What factors are in effect now? | `aidlc-stage-credits \| sed -n '/^Settings in effect/,/^Inputs/p'` |

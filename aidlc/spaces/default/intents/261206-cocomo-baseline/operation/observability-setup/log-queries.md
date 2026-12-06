# Log Queries

No CloudWatch Logs Insights: the tool writes no logs. It prints its report or messages to the terminal, with warnings and errors on standard error and a non-zero exit code. Pipeline logs live in GitHub Actions and are read with `gh`.

| Question | Query |
|----------|-------|
| Why did the last failed run fail? | `gh run view --log-failed $(gh run list --status failure --limit 1 --json databaseId --jq '.[0].databaseId')` |
| How often does `test` fail on main? | `gh run list --workflow test --branch main --limit 100 --json conclusion --jq 'map(select(.conclusion=="failure")) \| length'` |
| Which tags have no release? | compare `git tag` with `gh release list` |
| How long did the last release take? | `gh run list --workflow release --limit 1 --json startedAt,updatedAt` |
| What is the `cocomo h` figure of one intent? | `aidlc-stage-credits report --intent <name>`: the subtotal row and the `cocomo h:` line |
| Which lines is it made from? | `aidlc-stage-credits artifacts --intent <name>`: `changed files: <n> (+<added> -<removed> lines)` per stage; the figure uses the added lines |
| Check the arithmetic by hand | `PM = 2.94 x (total added lines / 1000)^1.0997` at nominal ratings, hours = `PM x 152`; each stage gets its lines divided by the total |
| What was stored in an export? | open the export file: `cocomo_hours` per stage in each stage entry (format 5) |
| Which settings are in effect? | `aidlc/stage-credits-rates.json` (or the `--rates-file` file): the optional `cocomo` block; with none, the nominal defaults apply |

Retention: GitHub keeps run logs for 90 days by default; no other retention rule applies.

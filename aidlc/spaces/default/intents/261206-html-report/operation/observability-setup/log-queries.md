# Log Queries

No CloudWatch Logs Insights: the tool writes no logs. It prints its report or messages to the terminal, with warnings and errors on standard error and a non-zero exit code. Pipeline logs live in GitHub Actions and are read with `gh`.

| Question | Query |
|----------|-------|
| Why did the last failed run fail? | `gh run view --log-failed $(gh run list --status failure --limit 1 --json databaseId --jq '.[0].databaseId')` |
| How often does `test` fail on main? | `gh run list --workflow test --branch main --limit 100 --json conclusion --jq 'map(select(.conclusion=="failure")) \| length'` |
| Which tags have no release? | compare `git tag` with `gh release list` |
| How long did the last release take? | `gh run list --workflow release --limit 1 --json startedAt,updatedAt` |
| Was the page written? | check the exit code (`echo $?` right after the command) and that the file exists; the text report is printed either way |
| Does the page hold what the text holds? | run the same command without `--html` and compare the figures; the page is built from the same data |
| Does the page stay offline and plain? | search the file for `<script`, `<link`, `<img` and `http`: there should be none |
| What does the page contain? | open it in a browser, or read it as text; it has a title, a caption per table and no date |

Retention: GitHub keeps run logs for 90 days by default; no other retention rule applies. The HTML file is kept wherever you save it.

# Dashboards

Scope: the release pipeline of `aidlc-stage-credits`, and the output of the `adjust` command. The tool runs on each person's machine and has nothing to chart. No CloudWatch dashboard is created.

The "dashboard" is the GitHub Actions page of the repository, read with `gh`:

| View | Command | What to look for |
|------|---------|------------------|
| Latest test runs on main | `gh run list --workflow test --branch main --limit 5` | every run `success` |
| Latest release runs | `gh run list --workflow release --limit 5` | one `success` per `v*` tag |
| Published releases | `gh release list --limit 5` | the newest tag has a release with the `.tgz` asset (`v1.6.0` is the newest) |
| Version check | compare the `package.json` version with the newest release tag | they match |

Golden signals mapped to the pipeline:

| Signal | Meaning here |
|--------|--------------|
| Traffic | pushes and `v*` tags |
| Errors | runs that end `failure` or `cancelled` |
| Latency | run duration (about 9 to 12 s for `test`, about 33 s for `release` in the last runs) |
| Saturation | not applicable (GitHub-hosted runners) |

## The `adjust` command

It has no dashboard. Its signals are what it prints and its exit code (see `alarms.md` and `log-queries.md`): the line `Adjust: <n> stages of <n> intents (...)`, then either `Nothing was sent and no file was written` (no `--yes`) or the file path with the numbers adjusted, limited and skipped.

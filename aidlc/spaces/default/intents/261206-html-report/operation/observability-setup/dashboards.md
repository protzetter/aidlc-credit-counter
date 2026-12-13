# Dashboards

Scope: the release pipeline of `aidlc-stage-credits`, and the HTML page the tool can write. The tool runs on each person's machine and has nothing to chart. No CloudWatch dashboard is created.

The "dashboard" for the pipeline is the GitHub Actions page of the repository, read with `gh`:

| View | Command | What to look for |
|------|---------|------------------|
| Latest test runs on main | `gh run list --workflow test --branch main --limit 5` | every run `success` |
| Latest release runs | `gh run list --workflow release --limit 5` | one `success` per `v*` tag |
| Published releases | `gh release list --limit 5` | the newest tag has a release with the `.tgz` asset (`v1.8.0` is the newest) |
| Version check | compare the `package.json` version with the newest release tag | they match |

Golden signals mapped to the pipeline:

| Signal | Meaning here |
|--------|--------------|
| Traffic | pushes and `v*` tags |
| Errors | runs that end `failure` or `cancelled` |
| Latency | run duration (about 10 to 11 s for `test`, about 22 s for `release` in the last runs) |
| Saturation | not applicable (GitHub-hosted runners) |

## The HTML page

The page is itself the view: `aidlc-stage-credits report --html <file>` gives the report tables as a plain page, and `combine <exports> --html <file>` the team report. It has no script and no live data; it is a snapshot of the moment it was written, and holds no date, so keep the file name or folder dated if you keep several.

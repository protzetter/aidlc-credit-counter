# Dashboards

Scope: the release pipeline of `aidlc-stage-credits` only. The tool itself runs on each person's machine and has nothing to chart. No CloudWatch dashboard is created.

The "dashboard" is the GitHub Actions page of the repository (`gh run list`), read with these views:

| View | Command | What to look for |
|------|---------|------------------|
| Latest test runs on main | `gh run list --workflow test --branch main --limit 5` | every run `success` |
| Latest release runs | `gh run list --workflow release --limit 5` | one `success` per `v*` tag |
| Published releases | `gh release list --limit 5` | the newest tag has a release with the `.tgz` asset |
| Installed version check | `npm view` is not used (the package is not on npm); compare `package.json` version with the newest release tag | they match |

Golden signals mapped to the pipeline:

| Signal | Meaning here |
|--------|--------------|
| Traffic | pushes and `v*` tags |
| Errors | runs that end `failure` or `cancelled` |
| Latency | run duration (about 11 s for `test`, about 25 s for `release` in the last runs) |
| Saturation | not applicable (GitHub-hosted runners) |

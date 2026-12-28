# Dashboards

Scope: the release pipeline of `aidlc-stage-credits`, and the COCOMO calibration. No CloudWatch dashboard is created: the tool runs locally and reports nothing anywhere.

## Release pipeline

| View | Command | What to look for |
|------|---------|------------------|
| Latest test runs on main | `gh run list --workflow test --branch main --limit 5` | every run `success` |
| Latest release runs | `gh run list --workflow release --limit 5` | one `success` per `v*` tag |
| Published releases | `gh release list --limit 5` | the newest tag has a release with the `.tgz` asset (`v1.11.0` is the newest) |
| Version check | compare the `package.json` version with the newest release tag | they match |

| Signal | Meaning here |
|--------|--------------|
| Traffic | pushes and `v*` tags |
| Errors | runs that end `failure` or `cancelled` |
| Latency | run duration (10 to 12 s for `test`, 26 s for `release` on `v1.11.0`) |
| Saturation | not applicable (GitHub-hosted runners) |

## The calibration view

`aidlc-stage-credits calibrate` without `--yes` is the dashboard for the calibration. It writes nothing. Per scope it shows the intents used, lines, `manual h`, uncalibrated `cocomo h`, the factor and the lines per hour, and it marks scopes resting on one or two intents.

The report's explanation block shows the factors in effect and each intent's factor and lines per hour.

The baseline on 2026-12-13 (gross lines):

| Scope | Intents | Factor | Lines/h |
|---|---|---|---|
| bugfix | 2 | 6.580 | 0.4 |
| express | 10 | 0.244 | 9.0 |
| refactor | 1 | 0.154 | 13.8 |

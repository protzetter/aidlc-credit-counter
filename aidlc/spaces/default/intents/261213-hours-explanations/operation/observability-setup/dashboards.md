# Dashboards

Scope: the release pipeline of `aidlc-stage-credits`, and the explanation the report now ends with. The tool runs on each person's machine and reports nothing anywhere, so no CloudWatch dashboard is created.

## Release pipeline

The "dashboard" for the pipeline is the repository's GitHub Actions page, read with `gh`:

| View | Command | What to look for |
|------|---------|------------------|
| Latest test runs on main | `gh run list --workflow test --branch main --limit 5` | every run `success` |
| Latest release runs | `gh run list --workflow release --limit 5` | one `success` per `v*` tag |
| Published releases | `gh release list --limit 5` | the newest tag has a release with the `.tgz` asset (`v1.10.0` is the newest) |
| Version check | compare the `package.json` version with the newest release tag | they match |

| Signal | Meaning here |
|--------|--------------|
| Traffic | pushes and `v*` tags |
| Errors | runs that end `failure` or `cancelled` |
| Latency | run duration (11 to 21 s for `test`, 27 s for `release` on `v1.10.0`) |
| Saturation | not applicable (GitHub-hosted runners) |

## The explanation as a view of the settings

Since 1.10.0, the end of every `report` and `combine` output is a small status view of how the hours were worked out. It shows:
- where the hours table came from;
- the complexity limits;
- the COCOMO settings (`report` only);
- the adjustments state;
- each intent's points, level, lines and COCOMO figure.

Read it after changing `aidlc/stage-credits-rates.json` or `aidlc/stage-credits-adjustments.json`, to confirm the change took effect.

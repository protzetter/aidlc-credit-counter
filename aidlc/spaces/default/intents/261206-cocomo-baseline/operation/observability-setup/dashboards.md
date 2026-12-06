# Dashboards

Scope: the release pipeline of `aidlc-stage-credits`, and the `cocomo h` figure in `report`. The tool runs on each person's machine and has nothing to chart. No CloudWatch dashboard is created.

The "dashboard" for the pipeline is the GitHub Actions page of the repository, read with `gh`:

| View | Command | What to look for |
|------|---------|------------------|
| Latest test runs on main | `gh run list --workflow test --branch main --limit 5` | every run `success` |
| Latest release runs | `gh run list --workflow release --limit 5` | one `success` per `v*` tag |
| Published releases | `gh release list --limit 5` | the newest tag has a release with the `.tgz` asset (`v1.7.0` is the newest) |
| Version check | compare the `package.json` version with the newest release tag | they match |

Golden signals mapped to the pipeline:

| Signal | Meaning here |
|--------|--------------|
| Traffic | pushes and `v*` tags |
| Errors | runs that end `failure` or `cancelled` |
| Latency | run duration (about 12 to 17 s for `test`, about 22 s for `release` in the last runs) |
| Saturation | not applicable (GitHub-hosted runners) |

## The `cocomo h` figure

It has no dashboard; `report` is the view. Read it like this:

| Where | What to look for |
|-------|------------------|
| the `cocomo h` column | a number on the stages that wrote lines, `n/a` on the others |
| the intent's subtotal row | the intent figure (the COCOMO result for the intent's total lines); the stage figures add up to it |
| the line `cocomo h: <figure> over <n> of <m> stages` under the table | how many stages the figure is split over; `n/a over 0 of <m>` means no lines were found |
| `aidlc-stage-credits artifacts --intent <name>` | the changed files and lines per stage that the figure is made from |
| an export file (`export`) | `cocomo_hours` per stage, the same shares, in format 5 |

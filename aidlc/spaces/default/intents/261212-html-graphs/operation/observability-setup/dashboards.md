# Dashboards

Scope: the release pipeline of `aidlc-stage-credits`, and the graphs on the HTML page the tool writes. The tool runs on each person's machine and reports nothing anywhere, so no CloudWatch dashboard is created.

## Release pipeline

The "dashboard" for the pipeline is the repository's GitHub Actions page, read with `gh`:

| View | Command | What to look for |
|------|---------|------------------|
| Latest test runs on main | `gh run list --workflow test --branch main --limit 5` | every run `success` |
| Latest release runs | `gh run list --workflow release --limit 5` | one `success` per `v*` tag |
| Published releases | `gh release list --limit 5` | the newest tag has a release with the `.tgz` asset (`v1.9.0` is the newest) |
| Version check | compare the `package.json` version with the newest release tag | they match |

| Signal | Meaning here |
|--------|--------------|
| Traffic | pushes and `v*` tags |
| Errors | runs that end `failure` or `cancelled` |
| Latency | run duration (11 to 15 s for `test`, 27 s for `release` on `v1.9.0`) |
| Saturation | not applicable (GitHub-hosted runners) |

## The page with graphs

Since 1.9.0 the page is itself a small dashboard of the AI-DLC work. It is a snapshot of the moment it was written: it has no live data and no date of its own, so date the file name or folder if you keep several.

- `report --html <file>` shows:
  - a summary table;
  - credits per intent;
  - hours per intent (actual and the three manual estimates);
  - hours saved per intent;
  - per intent, credits per stage and a timeline of the stage windows in UTC.
- `combine <exports> --html <file>` shows the same per intent and person, plus the elapsed hours per stage summed over people. It has no timeline.
- The legend buttons hide a series and rescale the axis. Hide `cocomo h` when it dwarfs the other series.

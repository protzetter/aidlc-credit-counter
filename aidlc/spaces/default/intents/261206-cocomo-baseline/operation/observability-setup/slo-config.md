# SLO Configuration

The tool has no service level: it is a local command with no uptime. The objectives worth tracking are on the release pipeline. These are proposals for the owner to adjust (they repeat those of the earlier intents).

| SLI | SLO | Window | Measured by |
|-----|-----|--------|-------------|
| Share of `test` runs on `main` that end `success` | 95% | rolling 30 days | `gh run list --workflow test --branch main --limit 100 --json conclusion` |
| Share of `release` runs on `v*` tags that end `success` | 100% of tags end with a published release | each release | `gh run list --workflow release --json conclusion` against `gh release list` |
| Time from tag push to published release | under 5 minutes | each release | the `release` run duration (22 s for `v1.7.0`) |

Error budget: 5% of `test` runs in 30 days. When it is used up, stop adding features until `main` is green again. Release failures have no budget: each one is fixed before the next tag.

`cocomo h` has no SLO: it is an estimate shown beside two other estimates, with no ground truth yet to hold it to. When actual hours are available, comparing the three figures against them is the first useful measure; that is a decision for the owner, not a target set here.

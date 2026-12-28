# SLO Configuration

The tool has no service level: it is a local command with no uptime. The objectives worth tracking are on the release pipeline. These are proposals for the owner to adjust, and they repeat those of the earlier intents.

| SLI | SLO | Window | Measured by |
|-----|-----|--------|-------------|
| Share of `test` runs on `main` that end `success` | 95% | rolling 30 days | `gh run list --workflow test --branch main --limit 100 --json conclusion` |
| Share of `release` runs on `v*` tags that end `success` | 100% of tags end with a published release | each release | `gh run list --workflow release --json conclusion` against `gh release list` |
| Time from tag push to published release | under 5 minutes | each release | the `release` run duration (26 s for `v1.11.0`) |

**Error budget:** 5% of `test` runs in 30 days. Release failures have no budget.

**The calibration:** it has no SLO, but there is a target the person set ("cocomo equals estimated manual hours"):

| Target | Limit | Measured |
|---|---|---|
| Per scope, after `calibrate --yes`, `cocomo h` total equals `manual h` total over the intents used | within rounding | met for bugfix, express and refactor on the scratch check during Build and Test |
| A scope's factor rests on at least 3 intents before it is trusted | 3 intents | express 10 (met); bugfix 2 and refactor 1 (not yet) |

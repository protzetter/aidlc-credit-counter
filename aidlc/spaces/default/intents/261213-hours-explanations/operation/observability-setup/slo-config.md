# SLO Configuration

The tool has no service level: it is a local command with no uptime. The objectives worth tracking are on the release pipeline. These are proposals for the owner to adjust, and they repeat those of the earlier intents.

| SLI | SLO | Window | Measured by |
|-----|-----|--------|-------------|
| Share of `test` runs on `main` that end `success` | 95% | rolling 30 days | `gh run list --workflow test --branch main --limit 100 --json conclusion` |
| Share of `release` runs on `v*` tags that end `success` | 100% of tags end with a published release | each release | `gh run list --workflow release --json conclusion` against `gh release list` |
| Time from tag push to published release | under 5 minutes | each release | the `release` run duration (27 s for `v1.10.0`) |

**Error budget:** 5% of `test` runs in 30 days. When it is used up, stop adding features until `main` is green again. Release failures have no budget: each one is fixed before the next tag.

**The explanation:** it has no service level, but it has two limits from the requirements, which Build and Test measured on this project:

| Target | Limit | Measured |
|--------|-------|----------|
| Block length (NFR5) | about 25 lines plus one per intent | 26 plus 13 = 39 lines |
| Agreement with the table (FR4.3) | each intent's COCOMO figure equals its subtotal | sum 5097.54 h against TOTAL 5097.55 h (rounding) |

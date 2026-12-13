# SLO Configuration

The tool has no service level: it is a local command with no uptime. The objectives worth tracking are on the release pipeline. These are proposals for the owner to adjust, and they repeat those of the earlier intents.

| SLI | SLO | Window | Measured by |
|-----|-----|--------|-------------|
| Share of `test` runs on `main` that end `success` | 95% | rolling 30 days | `gh run list --workflow test --branch main --limit 100 --json conclusion` |
| Share of `release` runs on `v*` tags that end `success` | 100% of tags end with a published release | each release | `gh run list --workflow release --json conclusion` against `gh release list` |
| Time from tag push to published release | under 5 minutes | each release | the `release` run duration (27 s for `v1.9.0`) |

**Error budget:** 5% of `test` runs in 30 days. When it is used up, stop adding features until `main` is green again. Release failures have no budget: each one is fixed before the next tag.

**The page:** it has no service level, but it has two size and speed targets from NFR6, which Build and Test measured on this project:

| Target | Limit | Measured |
|--------|-------|----------|
| Time to write the page for all intents | under 1 s | 0.23 s for 12 intents |
| Page size | at most a few hundred kB | 118 kB |

Check both again when the project has many more intents, for example with `time aidlc-stage-credits --html <file>`.

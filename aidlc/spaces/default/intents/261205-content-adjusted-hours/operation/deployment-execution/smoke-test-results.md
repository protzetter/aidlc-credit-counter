# Smoke Test Results: aidlc-stage-credits 1.5.0

| Check | Where | Result |
|-------|-------|--------|
| Tag matches package version | release workflow, `test` job, step "Tag matches package version" | success |
| Full test suite | release workflow, `test` job, `npm test` | success |
| Pack | release workflow, `release` job, `npm pack` | success |
| Install the packed tarball and run `npx aidlc-stage-credits --help` | release workflow, `release` job, "Smoke test the packed tarball" | success |
| Release asset present | `gh release view v1.5.0` | `aidlc-stage-credits-1.5.0.tgz` attached, https://github.com/protzetter/aidlc-credit-counter/releases/tag/v1.5.0 |
| Local: report on real data | `node aidlc-stage-credits/bin/aidlc-stage-credits.mjs --intent 261205-content-adjusted-hours` (Build and Test) | exit 0, new columns and adjusted headline shown |
| Local: artifacts on real data | `node aidlc-stage-credits/bin/aidlc-stage-credits.mjs artifacts` (Build and Test) | exit 0, files per stage listed |

Verdict: pass.

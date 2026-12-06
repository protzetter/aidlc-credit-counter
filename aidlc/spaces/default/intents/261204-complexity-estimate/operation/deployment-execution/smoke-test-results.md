# Smoke Test Results

Target: the published release asset `aidlc-stage-credits-1.5.0.tgz` of GitHub release `v1.5.0` (contains the 1.4.0 complexity estimate).

| Step | Command | Result |
|------|---------|--------|
| Download the asset | `gh release download v1.5.0 --pattern '*.tgz'` | success |
| Unpack | `tar -xzf` | success; `src/` holds `complexity.mjs` among 9 modules |
| Run | `node package/bin/aidlc-stage-credits.mjs report` in this project | exit 0; headline first, 6 intents, each intent name followed by its level (for example `261122-stage-credit-counter (small)`) |
| Cleanup | removed the scratch folder | done |

Result: pass.

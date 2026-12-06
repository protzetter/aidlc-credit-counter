# Smoke Test Results

Target: the published release asset `aidlc-stage-credits-1.7.0.tgz` of GitHub release `v1.7.0`.

| Step | Command | Result |
|------|---------|--------|
| Download the asset | `gh release download v1.7.0 --pattern '*.tgz'` | success |
| Unpack | `tar -xzf` | success; `src/` holds `cocomo.mjs` among 12 modules |
| `report` for this intent | `node package/bin/aidlc-stage-credits.mjs report --intent 261206-cocomo-baseline` | exit 0; `cocomo h` column shown: code-generation 523.81, subtotal 584.24, line `cocomo h: 584.24 over 2 of 9 stages`; the other columns as before |
| `export` | `node package/bin/aidlc-stage-credits.mjs export x.json --person smoke` | `format_version` 5; each stage has `stage, credits, elapsed_hours, multiplier, cocomo_hours` |
| Cleanup | removed the scratch folder | done |

Result: pass. The published figures equal those from the working tree before the release (584.24 h for this intent).

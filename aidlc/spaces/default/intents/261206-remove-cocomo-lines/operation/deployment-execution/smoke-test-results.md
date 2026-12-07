# Smoke Test Results

Target: the published release asset `aidlc-stage-credits-1.7.2.tgz` of GitHub release `v1.7.2`.

| Step | Command | Result |
|------|---------|--------|
| Download the asset | `gh release download v1.7.2 --pattern '*.tgz'` | success |
| Unpack | `tar -xzf` | success |
| `report` (all intents) | `node package/bin/aidlc-stage-credits.mjs report` | exit 0; 0 lines containing `cocomo h:` |
| `report` for one intent | `... report --intent 261206-cocomo-baseline` | the TOTAL row still shows 584.24 in the `cocomo h` column (the same figure as before the release) |
| `export` | `... export x.json --person smoke` | 0 lines containing `cocomo h:` on screen; the file is `format_version` 5 with `stage, credits, elapsed_hours, multiplier, cocomo_hours` per stage |
| Cleanup | removed the scratch folder | done |

Result: pass.

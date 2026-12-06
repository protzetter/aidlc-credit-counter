# Smoke Test Results

Target: the published release asset `aidlc-stage-credits-1.7.1.tgz` of GitHub release `v1.7.1`.

| Step | Command | Result |
|------|---------|--------|
| Download the asset | `gh release download v1.7.1 --pattern '*.tgz'` | success |
| Unpack | `tar -xzf` | success |
| Built-in table | read `BUILT_IN_RATES` from the unpacked `src/rates.mjs` | `code-generation` 89.6 / 44.8 / 89.6 / 134.4 and `deployment-execution` 11.2 / 5.6 / 11.2 / 22.4 for express / poc / refactor / default; express large `code-generation` 179.2 |
| `--help` | `node package/bin/aidlc-stage-credits.mjs --help` | exit 0, usage printed |
| `report` | `node package/bin/aidlc-stage-credits.mjs report --intent 261206-rate-table-update` | exit 0, headline and table printed (this project's rates file applies, so its figures use your project hours) |
| Cleanup | removed the scratch folder | done |

Result: pass.

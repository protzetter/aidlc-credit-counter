# Smoke Test Results

Target: the published release asset `aidlc-stage-credits-1.6.0.tgz` of GitHub release `v1.6.0`.

| Step | Command | Result |
|------|---------|--------|
| Download the asset | `gh release download v1.6.0 --pattern '*.tgz'` | success |
| Unpack | `tar -xzf` | success; `src/` holds `assistant.mjs` and `changes.mjs` among 11 modules |
| `adjust` without `--yes` | `node package/bin/aidlc-stage-credits.mjs adjust --assistant 'kiro-cli chat'` in this project | exit 0; listed 5 stages of this intent, 4 skipped for no readable artifact, named the command and what would be sent, and said nothing was sent and no file was written |
| `adjust` with no assistant | same without `--assistant` | refused with how to set one |
| `report` | `node package/bin/aidlc-stage-credits.mjs report` | exit 0; headline first, 7 intents |
| Cleanup | removed the scratch folder | done |

Result: pass. A run of `adjust --yes` against a real assistant was not made (it sends stage names and file lists to the assistant and rewrites your adjustments file); that is yours to run.

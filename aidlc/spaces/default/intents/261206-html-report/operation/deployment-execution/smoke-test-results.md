# Smoke Test Results

Target: the published release asset `aidlc-stage-credits-1.8.0.tgz` of GitHub release `v1.8.0`.

| Step | Command | Result |
|------|---------|--------|
| Download the asset | `gh release download v1.8.0 --pattern '*.tgz'` | success |
| Unpack | `tar -xzf` | success; `src/` holds `html.mjs` among 13 modules |
| `report --html` | `node package/bin/aidlc-stage-credits.mjs report --intent 261206-html-report --html r.html` | exit 0; a 4.7 KB page titled "Stage credits report"; 0 references to a script, link, image or `http` address |
| Same command again | same, onto the existing file | refused: `r.html exists; use --force to replace it.`, exit 1 |
| With `--force` | same plus `--force` | exit 0, file replaced |
| Cleanup | removed the scratch folder | done |

Result: pass. The page was read as text, not opened in a browser.

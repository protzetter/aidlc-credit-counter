# Health Check Report: v1.11.0

| Check | Status |
|---|---|
| `test` workflow on `main` (`1651fc7`) | success, 10 s |
| `test` workflow on `v1.11.0` | success, 12 s |
| `release` workflow on `v1.11.0` | success, 26 s |
| GitHub release `v1.11.0` | published, not a draft, 1 asset (`aidlc-stage-credits-1.11.0.tgz`, 68,666 bytes) |
| Tarball smoke test (see `smoke-test-results.md`) | passed |
| `main` and `origin/main` | level at `1651fc7` |

**Verdict: healthy.** This is a command-line package, not a running service, so the health checks are the workflow results, the published asset and the smoke test.

**Open item, the person's decision:** `aidlc/stage-credits-rates.json` gained a `cocomo.factors` block at 17:18:34. It is not part of the release (see `deployment-log.md`).

## Sources

- `build-test-results`: `construction/build-and-test/test-results.md` (224 of 224 pass, and the live checks)
- `deployment-log.md` and `smoke-test-results.md` in this folder

# Health Check Report: v1.9.0

| Check | Status |
|---|---|
| `test` workflow on `main` (`b25269f`) | success, 11 s |
| `test` workflow on `v1.9.0` | success, 15 s |
| `release` workflow on `v1.9.0` | success, 27 s |
| GitHub release `v1.9.0` | published, not a draft, 1 asset (`aidlc-stage-credits-1.9.0.tgz`, 57,137 bytes) |
| Tarball smoke test (see `smoke-test-results.md`) | passed |
| `main` and `origin/main` | level at `b25269f` |

**Verdict: healthy.** This is a command-line package, not a running service, so the health checks are the workflow results, the published asset and the smoke test.

One open item: the graphs and the legend buttons have not been looked at in a real browser.

## Sources

- `build-test-results`: `construction/build-and-test/test-results.md` (185 of 185 pass, and the live checks)
- `deployment-log.md` and `smoke-test-results.md` in this folder

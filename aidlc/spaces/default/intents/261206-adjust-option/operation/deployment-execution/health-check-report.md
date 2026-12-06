# Health Check Report

This is a command-line package, not a running service, so health means: the release is published, its pipeline passed, and the tests pass.

| Check | Expected | Actual | Verdict |
|-------|----------|--------|---------|
| GitHub release `v1.6.0` | published, with the package tarball | published, not draft, asset `aidlc-stage-credits-1.6.0.tgz` | Healthy |
| `test` workflow on main and on `v1.6.0` | success | success | Healthy |
| `release` workflow on `v1.6.0` | success | success (33 s) | Healthy |
| Test suite on the committed tree | all pass | 138 of 138 (run in Build and Test, on the same files) | Healthy |
| Published package runs | `report` exits 0, `adjust` without `--yes` exits 0 and sends nothing | both as expected (see `smoke-test-results.md`) | Healthy |

Observations (not failures):

- The `release` job ran straight through without waiting for an approval, so the GitHub `release` environment appears to have no required reviewer, although `release.yml` says it has one.
- GitHub may mark an older release as "Latest" if it was published last; `v1.6.0` is the newest version.
- `adjust` has not been run against a real assistant, so how a real program answers the prompt is untested.

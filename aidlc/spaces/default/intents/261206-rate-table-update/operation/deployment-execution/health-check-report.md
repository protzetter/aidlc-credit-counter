# Health Check Report

This is a command-line package, not a running service, so health means: the release is published, its pipeline passed, and the tests pass.

| Check | Expected | Actual | Verdict |
|-------|----------|--------|---------|
| GitHub release `v1.7.1` | published, with the package tarball | published, not draft, asset `aidlc-stage-credits-1.7.1.tgz` | Healthy |
| `test` workflow on main and on `v1.7.1` | success | success | Healthy |
| `release` workflow on `v1.7.1` | success | success (29 s) | Healthy |
| Test suite on the committed tree | all pass | 169 of 169 (run again before the commit) | Healthy |
| Published package has the new table | the eight values | as given (see `smoke-test-results.md`) | Healthy |

Observations (not failures):

- The `release` job ran straight through without waiting for an approval, so the GitHub `release` environment appears to have no required reviewer, although `release.yml` says it has one.
- Reports shift for everyone without a rates file; this project is not affected because of its rates file.
- The COCOMO II value tables are still unchecked against the model manual, and `adjust` has not been run against a real assistant (both from earlier intents).

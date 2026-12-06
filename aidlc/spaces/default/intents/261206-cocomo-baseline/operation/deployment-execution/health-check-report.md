# Health Check Report

This is a command-line package, not a running service, so health means: the release is published, its pipeline passed, and the tests pass.

| Check | Expected | Actual | Verdict |
|-------|----------|--------|---------|
| GitHub release `v1.7.0` | published, with the package tarball | published, not draft, asset `aidlc-stage-credits-1.7.0.tgz` | Healthy |
| `test` workflow on main and on `v1.7.0` | success | success | Healthy |
| `release` workflow on `v1.7.0` | success | success (22 s) | Healthy |
| Test suite on the committed tree | all pass | 167 of 167 (run again before the commit) | Healthy |
| Published package runs | `report` and `export` exit 0 with the new column and field | both as expected (see `smoke-test-results.md`) | Healthy |

Observations (not failures):

- The `release` job ran straight through without waiting for an approval, so the GitHub `release` environment appears to have no required reviewer, although `release.yml` says it has one.
- The COCOMO II value tables have not been checked against the model manual (assumption A1); only the nominal values and one worked example are pinned by tests.
- `cocomo h` is far above `manual h` on this project (584 h against 36 h for this intent); see `test-results.md` for the causes.
- A real assistant for `adjust` has not been run.

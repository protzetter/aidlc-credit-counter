# Health Check Report

There is no running service, so health means: the packaged command installs and runs, reads the real data, and the release path is in place. Sources: Build and Test's `test-results.md` (the consumed `build-test-results`) and `smoke-test-results.md`.

| Check | Status | Evidence |
|---|---|---|
| Package installs from its tarball (1.2.0) | healthy | `smoke-test-results.md` |
| Command runs and lists its actions | healthy | `--help` exit 0 |
| Reads real Kiro data for all intents, grouped with subtotals | healthy | 3 intents, 66 records, TOTAL 392.105 = subtotals plus outside |
| Unit tests | healthy | 56 of 56 pass |
| Release 1.1.0 on GitHub | pushed by the person | tag `v1.1.0` found with `git ls-remote` |
| Release workflow for 1.2.0 | not yet run | starts when the person pushes the `v1.2.0` tag |
| CI workflow on GitHub | not yet run for 1.2.0 | starts on the push |

## Open Items

- The person pushes `main` and the tag `v1.2.0` (commands in `deployment-log.md`) and approves the release in GitHub.
- A stage still running shows 0.000 until it completes, and its credits sit on "outside any stage" meanwhile.
- A group's printed stage rows can differ from its printed subtotal by a thousandth (rounding of each figure).

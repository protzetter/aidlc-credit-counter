# Deployment Execution Questions

Context: there is no environment to deploy to. The release is a commit and a tag that the existing `.github/workflows/release.yml` and `test.yml` run on when pushed. No AWS target, no database, no dependent services.

What changed since these questions were first written: the complexity estimate (1.4.0) was committed and released inside version 1.5.0, by the deployment of intent `261205-content-adjusted-hours` (commit `b7da7ab`, tag `v1.5.0`, pushed; test and release workflows succeeded; GitHub release `v1.5.0` exists). That deployment answered the two earlier questions already: no `v1.4.0` tag, and one commit that included this intent's records. The tree now also holds later, uncommitted package changes (for example `src/changes.mjs`) that belong to other work, not to this intent.

## Q1. What does this stage do, given 1.4.0 already shipped inside v1.5.0?

A. Record the release that already happened: write the deployment log, smoke test results and health check report from checks on `v1.5.0` (tests, `npm pack --dry-run`, GitHub release and workflow runs). No new commit, tag or push.
B. Cut a separate `v1.4.0` release on top of the current commit as well (a tag for a version older than `v1.5.0`; not recommended).
C. Skip this stage; nothing is deployed for this intent.
X. Other (please specify)

[Answer]: A

# Deployment Execution Questions

Pre-deployment checks (done before these questions):

- No AWS target: the package ships as a GitHub release built by `.github/workflows/release.yml` when a `v*` tag is pushed (tests, tag must equal the `package.json` version, approval in the `release` environment, `npm pack`, smoke test, release). No AWS identity check applies.
- Build and Test passed: 105 of 105 tests.
- No database, no migrations, no dependent services.
- Git: local `main` is 2 commits ahead of `origin/main` (v1.2.0 and v1.3.0 are committed and tagged locally but not pushed; the remote has only tag `v1.1.0`). Nothing from version 1.4.0 (complexity estimate) or 1.5.0 (this work) is committed. `package.json` says 1.5.0.

## Q1. [Release engineer] What to commit, and as which version

The working tree holds two pieces of uncommitted work: the complexity estimate (1.4.0, its own workflow still open at this same step) and this work (1.5.0). Both touch `rates.mjs`, `actions.mjs`, `cli.mjs`, the tests and `README.md`, so they cannot be split cleanly by file.

A. One commit for the package and both workflow records, tagged `v1.5.0` (the 1.4.0 work ships inside 1.5.0; no `v1.4.0` tag)
B. One commit for the package only, tagged `v1.5.0`; the `aidlc/` workflow records stay uncommitted
C. Commit locally, no tag
D. Commit nothing; I'll do it myself
X. Other (please specify)

[Answer]: A

## Q2. [Release engineer] Where it goes

Pushing to the shared remote is hard to undo. A pushed `v*` tag starts the release workflow, which still waits for an approval in the GitHub `release` environment before it publishes.

A. Push `main` (with the two unpushed commits and their tags) and the new tag to `origin`; you approve the release in GitHub
B. Push to a new branch and open a pull request; tag after it is merged
C. Do not push; keep everything local
X. Other (please specify)

[Answer]: A

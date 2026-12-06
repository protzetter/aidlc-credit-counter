# Deployment Execution Questions

Pre-deployment checks (done before these questions):

- No AWS target: the package ships as a GitHub release built by `.github/workflows/release.yml` when a `v*` tag is pushed (tests, tag must equal the `package.json` version, `npm pack`, smoke test of the tarball, release). No AWS identity check applies. Deployment Pipeline was skipped: the existing workflows already cover this.
- Build and Test passed: 169 of 169 tests; `npm pack --dry-run` gives `aidlc-stage-credits@1.7.1`, 16 files.
- No database, no migrations, no dependent services.
- Git: `main` is level with `origin/main` at `ed2c53e` (release `v1.7.0`). `package.json` says 1.7.1 and nothing from this work is committed.
- Not committed and not part of this work: 104 changed files under `.kiro/` (the AI-DLC install), `patrick.json` (an export file of yours), `aidlc/stage-credits-adjustments.json` (your adjustments data) and `aidlc/stage-credits-rates.json` (the project rates file with your eight hours). The package changes are `src/rates.mjs`, `package.json`, `README.md`, `test/hours.test.mjs` and `test/cli.test.mjs`, plus the AI-DLC records.
- If the project rates file were committed, everyone who clones the repository would get it, and it replaces the built-in table, so the new built-in hours would not apply to them.

## Q1. What to commit, and as which version

A. One commit for the package and the AI-DLC records under `aidlc/spaces/`, tagged `v1.7.1`; `.kiro/`, `patrick.json`, `aidlc/stage-credits-adjustments.json` and `aidlc/stage-credits-rates.json` stay uncommitted
B. Same as A, and also `aidlc/stage-credits-rates.json` (shared with everyone who clones the repository)
C. Commit locally, no tag
D. Commit nothing; I'll do it myself
X. Other (please specify)

[Answer]: A

## Q2. Where it goes

Pushing to the shared remote is hard to undo. A pushed `v*` tag starts the release workflow and publishes a GitHub release (it has published without waiting for an approval each time).

A. Push `main` and the new tag to `origin`
B. Push to a new branch and open a pull request; tag after it is merged
C. Do not push; keep everything local
X. Other (please specify)

[Answer]: A

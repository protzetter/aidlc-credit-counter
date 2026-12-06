# Deployment Execution Questions

Pre-deployment checks (done before these questions):

- No AWS target: the package ships as a GitHub release built by `.github/workflows/release.yml` when a `v*` tag is pushed (tests, tag must equal the `package.json` version, `npm pack`, smoke test of the tarball, release). No AWS identity check applies. Deployment Pipeline was skipped: the existing workflows already cover this.
- Build and Test passed: 138 of 138 tests; `npm pack --dry-run` gives `aidlc-stage-credits@1.6.0`, 15 files.
- No database, no migrations, no dependent services.
- Git: branch `main` is level with `origin/main` (last release commit `b7da7ab`, tag `v1.5.0`, published). `package.json` says 1.6.0 and nothing from this work is committed.
- The working tree holds more than this intent: package changes made after 1.5.0 by other work (`src/changes.mjs`, edits in `lib.mjs`, `artifacts.test.mjs`, `credits.test.mjs`; `actions.mjs` imports `changes.mjs`, so it ships with this release), 104 changed files under `.kiro/` (the AI-DLC install), a changed root `README.md` (install instructions added earlier), the AI-DLC records of this and earlier intents, and an untracked `aidlc/stage-credits-adjustments.json` (your adjustments data).

## Q1. What to commit, and as which version

A. One commit for the package (including the earlier uncommitted package changes) and the AI-DLC records under `aidlc/spaces/`, tagged `v1.6.0`; the root `README.md`, `.kiro/` and `aidlc/stage-credits-adjustments.json` stay uncommitted
B. Same as A, and the root `README.md` too
C. Commit locally, no tag
D. Commit nothing; I'll do it myself
X. Other (please specify)

[Answer]: A

## Q2. Where it goes

Pushing to the shared remote is hard to undo. A pushed `v*` tag starts the release workflow and publishes a GitHub release (last time it published without waiting for an approval).

A. Push `main` and the new tag to `origin`
B. Push to a new branch and open a pull request; tag after it is merged
C. Do not push; keep everything local
X. Other (please specify)

[Answer]: A

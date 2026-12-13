# Deployment Execution Questions

Pre-deployment checks (done before these questions):

- No AWS target: the package ships as a GitHub release built by `.github/workflows/release.yml` when a `v*` tag is pushed (tests, tag must equal the `package.json` version, `npm pack`, smoke test of the tarball, release). No AWS identity check applies. Deployment Pipeline was skipped: the existing workflows already cover this, and the HTML page is a file the person shares, not a site built by a workflow.
- Build and Test passed: 176 of 176 tests; `npm pack --dry-run` gives `aidlc-stage-credits@1.8.0`, 17 files.
- No database, no migrations, no dependent services.
- Git: `main` is level with `origin/main` at `b818e9f` ("docs: add rate table calibration guide and configuration documentation"), your commit after the last release (`v1.7.2` on `660200a`). Nothing from this work is committed.
- Not committed: the package changes for 1.8.0 (new `src/html.mjs` and `test/html.test.mjs`; edits to `actions.mjs`, `cli.mjs`, `intents.mjs`, `package.json`, `README.md`, `SKILL.md` and the tests), the root `README.md` (the `--html` documentation), the AI-DLC records of this and earlier intents, and `patrick.json` (an export file of yours).

## Q1. What to commit, and as which version

A. One commit for the package (including both package docs), the AI-DLC records under `aidlc/spaces/` and the root `README.md`, tagged `v1.8.0`; `patrick.json` stays uncommitted
B. Same as A, without the root `README.md` (it stays uncommitted)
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

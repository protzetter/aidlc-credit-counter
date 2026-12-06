# Deployment Execution Questions

Pre-deployment checks (done before these questions):

- No AWS target: the package ships as a GitHub release built by `.github/workflows/release.yml` when a `v*` tag is pushed (tests, tag must equal the `package.json` version, `npm pack`, smoke test of the tarball, release). No AWS identity check applies. Deployment Pipeline was skipped: the existing workflows already cover this.
- Build and Test passed: 167 of 167 tests; `npm pack --dry-run` gives `aidlc-stage-credits@1.7.0`, 16 files. `cocomo h` is computed once per intent and split by share of lines (the change you asked for after the first build).
- No database, no migrations, no dependent services.
- Git: `main` is level with `origin/main` at `070c22b` ("docs: expand installation and usage documentation"), which is after the last release (`v1.6.0` on `e8bac01`). That commit already carries the README text for `adjust` and `cocomo h` on `main`, so the documentation for 1.7.0 is public a little before the code.
- Not committed: the package changes for 1.7.0 (new `src/cocomo.mjs` and `test/cocomo.test.mjs`; edits to `actions.mjs`, `changes.mjs`, `exportfile.mjs`, `intents.mjs`, `rates.mjs`, `assistant.mjs` (the error-message fix made after 1.6.0), `SKILL.md`, `package.json` (1.7.0) and the tests), 104 changed files under `.kiro/` (the AI-DLC install), and the AI-DLC records of this and earlier intents.

## Q1. What to commit, and as which version

A. One commit for the package (including the `assistant.mjs` fix) and the AI-DLC records under `aidlc/spaces/`, tagged `v1.7.0`; `.kiro/` stays uncommitted
B. Commit locally, no tag
C. Commit nothing; I'll do it myself
X. Other (please specify)

[Answer]: A

## Q2. Where it goes

Pushing to the shared remote is hard to undo. A pushed `v*` tag starts the release workflow and publishes a GitHub release (it has published without waiting for an approval each time).

A. Push `main` and the new tag to `origin`
B. Push to a new branch and open a pull request; tag after it is merged
C. Do not push; keep everything local
X. Other (please specify)

[Answer]: A

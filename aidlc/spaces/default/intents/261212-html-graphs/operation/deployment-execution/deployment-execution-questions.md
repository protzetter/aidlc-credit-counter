# Deployment Execution Questions

Checks done before these questions:

- **Release route:** there is no AWS target. The package ships as a GitHub release, built by `.github/workflows/release.yml` when a `v*` tag is pushed. That workflow runs the tests, checks that the tag equals the `package.json` version, runs `npm pack`, smoke-tests the tarball and publishes the release. No AWS identity check applies. Deployment Pipeline was skipped because the existing workflows already cover this release.
- **Build and Test passed:** 185 of 185 tests. `npm pack --dry-run` gives `aidlc-stage-credits@1.9.0` with 18 files.
- **No other systems:** there is no database, no migration and no dependent service.
- **Git:** `main` is level with `origin/main` at `1041076` ("aidlc update"), your commit after the last release (`v1.8.0` on `c6fad86`). Nothing from this work is committed.
- **This work, not committed yet:**
  - In the package: new `src/charts.mjs` and `test/charts.test.mjs`; edits to `actions.mjs`, `html.mjs`, `intents.mjs`, `package.json`, `README.md`, `SKILL.md` and the tests.
  - The root `README.md`.
  - The AI-DLC records of this intent, plus the uncommitted end of `261206-html-report` and `intents.json`.
- **Changed by you, left out of every option below:** `.gitignore`, `AGENTS.md`, `.kiro/tools/data/root-blocks/gitignore`, `patrick.json` and `rep.html`.

## Q1. What to commit, and as which version

A. One commit for the package (including both package docs), the AI-DLC records under `aidlc/spaces/` and the root `README.md`, tagged `v1.9.0`; the files you changed stay uncommitted
B. Same as A, without the root `README.md` (it stays uncommitted)
C. Commit locally, no tag
D. Commit nothing; I'll do it myself
X. Other (please specify)

[Answer]: A

## Q2. Where it goes

Pushing to the shared remote is hard to undo. A pushed `v*` tag starts the release workflow and publishes a GitHub release. Each time so far, it has published without waiting for an approval.

A. Push `main` and the new tag to `origin`
B. Push to a new branch and open a pull request; tag after it is merged
C. Do not push; keep everything local
X. Other (please specify)

[Answer]: A

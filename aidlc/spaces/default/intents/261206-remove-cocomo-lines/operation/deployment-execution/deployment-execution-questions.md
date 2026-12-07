# Deployment Execution Questions

Pre-deployment checks (done before these questions):

- No AWS target: the package ships as a GitHub release built by `.github/workflows/release.yml` when a `v*` tag is pushed (tests, tag must equal the `package.json` version, `npm pack`, smoke test of the tarball, release). No AWS identity check applies. Deployment Pipeline was skipped: the existing workflows already cover this.
- Build and Test passed: 170 of 170 tests; `npm pack --dry-run` gives `aidlc-stage-credits@1.7.2`, 16 files.
- No database, no migrations, no dependent services.
- Git: `main` is level with `origin/main` at `e104889` ("stage credits adjustments"), after the last release (`v1.7.1` on `acd7172`). Your own commits since then are `f07ae12` (kiro upgraded files), `111119c` (intent files) and `e104889`, which added `aidlc/stage-credits-rates.json` and `aidlc/stage-credits-adjustments.json` to the repository. A committed rates file replaces the built-in hours for everyone who clones the repository.
- Not committed: the package changes for 1.7.2 (`src/intents.mjs`, `src/actions.mjs`, `package.json`, the three test files, `aidlc-stage-credits/README.md` and `SKILL.md`), the root `README.md` (the count-line text, and also your own paragraph about Kiro CLI as the `adjust` assistant), `patrickrotzetter` export file `patrick.json`, and the AI-DLC records of this and earlier intents.

## Q1. What to commit, and as which version

A. One commit for the package (including both package docs) and the AI-DLC records under `aidlc/spaces/`, tagged `v1.7.2`, plus the root `README.md` (which carries your Kiro CLI paragraph); `patrick.json` stays uncommitted
B. Same as A, without the root `README.md` (it stays uncommitted, so the root README keeps describing nothing about the count line either way, but your Kiro CLI paragraph is not published)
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

# Deployment Execution Questions

Checks done before these questions:

- **Release route:** there is no AWS target. The package ships as a GitHub release, built by `.github/workflows/release.yml` when a `v*` tag is pushed. That workflow runs the tests, checks that the tag equals the `package.json` version, runs `npm pack`, smoke-tests the tarball and publishes the release. Deployment Pipeline was skipped because the existing workflows already cover this release.
- **Build and Test passed:** 204 of 204 tests. `npm pack --dry-run` gives `aidlc-stage-credits@1.10.0` with 19 files.
- **No other systems:** there is no database, no migration and no dependent service.
- **Git:** `main` is level with `origin/main` at `b25269f` (`v1.9.0`). Nothing from this work is committed.
- **This work, not committed yet:**
  - In the package: new `src/explain.mjs` and `test/explain.test.mjs`; edits to `actions.mjs`, `intents.mjs`, `rates.mjs`, `package.json`, `README.md`, `SKILL.md` and three tests.
  - The root `README.md`.
  - The updated code knowledge base under `aidlc/spaces/default/codekb/`.
  - The AI-DLC records of this intent, the uncommitted end of `261212-html-graphs`, and `intents.json`.
- **Not from this work, left out of every option below:** `.gitignore`, `AGENTS.md`, `.kiro/tools/data/root-blocks/gitignore`, the new `.github/agents/`, `.github/hooks/`, `.github/skills/` and `.kiro/skills/impeccable/` folders, `patrick.json` and `rep.html`.

## Q1. What to commit, and as which version

A. One commit for the package (including both package docs), the AI-DLC records under `aidlc/spaces/` (records and code knowledge base) and the root `README.md`, tagged `v1.10.0`; the files listed above as not from this work stay uncommitted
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

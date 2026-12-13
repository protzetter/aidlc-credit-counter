# Deployment Execution Questions

Checks done before these questions:

- **Release route:** there is no AWS target. The package ships as a GitHub release, built by `.github/workflows/release.yml` when a `v*` tag is pushed. That workflow runs the tests, checks that the tag equals the `package.json` version, runs `npm pack`, smoke-tests the tarball and publishes the release. Deployment Pipeline was skipped because the existing workflows already cover this release.
- **Build and Test passed:** 224 of 224 tests. `npm pack --dry-run` gives `aidlc-stage-credits@1.11.0` with 19 files.
- **Git:** `main` is level with `origin/main` at `49b8931` (`v1.10.0`). Nothing from this work is committed.
- **This work, not committed yet:**
  - In the package: new `test/calibrate.test.mjs`; edits to `actions.mjs`, `changes.mjs`, `cli.mjs`, `cocomo.mjs`, `explain.mjs`, `intents.mjs`, `package.json`, `README.md`, `SKILL.md` and three tests.
  - The root `README.md`.
  - The code knowledge base and the AI-DLC records under `aidlc/spaces/`.
- **Also in the package, not part of this work:** uncommitted changes to `src/html.mjs` and `test/html.test.mjs`, written at 15:22, after the 1.10.0 release. They add sticky table headers, a scrolling table wrapper and repeated row headers on the HTML page. The full suite passes with them in place.
- **Not part of this work, left out of every option:** `.gitignore`, `AGENTS.md`, `.kiro/tools/data/root-blocks/gitignore`, `.github/agents/`, `.github/hooks/`, `.github/skills/`, `.impeccable/`, `.kiro/skills/impeccable/`, `patrick.json` and `rep.html`.
- **The person's rates file:** `aidlc/stage-credits-rates.json` is unchanged. `calibrate --yes` has not been run on it.

## Q1. What to commit, and as which version

A. One commit for this work (the package, both package docs, the root `README.md` and the records under `aidlc/spaces/`), tagged `v1.11.0`, including the `html.mjs` and `html.test.mjs` changes
B. Same as A, but without the `html.mjs` and `html.test.mjs` changes (they stay uncommitted in the working tree)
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

# Deployment Execution Questions

How this tool is deployed: a commit on `main`, an annotated tag `v<version>`, and a push of both to `origin` (https://github.com/protzetter/aidlc-credit-counter.git). The tag starts the `release` workflow: it runs the tests, checks that the tag matches `package.json`, waits for the reviewer approval of the `release` environment, packs the tarball and publishes a GitHub release.

Checks done before asking: 267 of 267 tests pass, the dashboard bundle was rebuilt from the current source, `npm pack` contents are unchanged in kind (the bundle files are in `files`). The packages are still at version 1.13.1 and the docs already say "since 1.14.0".

**Something changed on the remote.** `origin/main` is 3 commits ahead of your local `main` (all by Dependabot, merged through pull requests #1 to #3): vite 6.4.6 to 8.4.6 and a newer `@vitejs/plugin-react` in `aidlc-stage-credits/dashboard/package.json` and its lock file, and a new `.github/dependabot.yml`. A push of a new commit is refused until those are brought in. The committed bundle `dist/app.js` and `dist/app.css` was built with vite 6, so after bringing them in the build tools are different from the ones that made the bundle.

Files in the working tree that no option below commits: `.gitignore` (your edit that ignores `.impeccable/` and the Impeccable skill folders), `.kiro/tools/data/root-blocks/gitignore`, `.kiro/bots/`, `AGENTS.md`, `aidlc/stage-credits-rates.json` (changed by an earlier calibrate run), `patrick.json`, `rep.html` and `dashboard.html` (a generated sample page).

## Q1. [Release engineer] What should be committed and tagged?

A. One commit with this work and the version number set to 1.14.0 (`aidlc-stage-credits/package.json`, the dashboard `package.json` and lock file, the pinned version in `test/cli.test.mjs`, the manual's version line), covering `aidlc-stage-credits/`, `README.md`, `docs/` and `aidlc/spaces/` (all intent records, including the deployment and observability notes of the two earlier intents that were never committed). Tag it `v1.14.0`. Everything in the list above stays uncommitted.
B. The same, with a different version number (say which).
C. Commit nothing. Skip the deployment; I do it myself later.
X. Other (please specify)

[Answer]: A

## Q2. [Release engineer] How should the three Dependabot commits on `origin/main` be brought in?

A. Rebase my commit on top of `origin/main` (a straight history), then install the dashboard tools (`npm install --prefix aidlc-stage-credits/dashboard`, needs the network), rebuild the bundle with vite 8, run the whole test suite, and commit the rebuilt bundle if it changed. If the rebase hits a conflict or the new vite fails the build or a test, I stop and ask you.
B. Merge `origin/main` into `main` (a merge commit), with the same install, rebuild and test steps.
C. Do not integrate: stop after the local commit and tag, so you can decide.
X. Other (please specify)

[Answer]: C

## Q3. [Release engineer] Should I push to `origin` and publish?

Why it matters: pushing `main` and the tag publishes the work and starts the release workflow (the release job waits for your approval in GitHub). It can be undone with `gh release delete`, deleting the tag and `git revert`, but a published release is visible to others. With Q2 answer C there is nothing to push.

A. Push `main` and the tag, then watch the `test` and `release` workflows.
B. Do not push. I will push myself.
X. Other (please specify)

[Answer]: B (not asked again: with Q2 answer C there is nothing to push)

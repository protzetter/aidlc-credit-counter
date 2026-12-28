# Deployment Execution Questions

How this tool is deployed: a commit on `main`, an annotated tag `v<version>`, and a push of both to `origin` (https://github.com/protzetter/aidlc-credit-counter.git). The tag starts the `release` workflow: it runs the tests, checks that the tag matches `package.json`, waits for the reviewer approval of the `release` environment, packs the tarball and publishes a GitHub release. This is how 1.11.0 went out.

Checks done before asking: the package is version 1.12.0, `npm pack --dry-run` lists 23 files including `dashboard/dist/app.js` and `app.css`, and 237 of 237 tests pass. `main` is level with `origin/main` at `1651fc7` (tag `v1.11.0`). Pushing and tagging cannot be taken back cleanly, so nothing is committed or pushed until you answer.

Files in the working tree that are not part of this work, and that no option below commits: `.github/agents/`, `.github/hooks/`, `.github/skills/`, `.impeccable/`, `.kiro/skills/impeccable/`, `.kiro/tools/data/root-blocks/gitignore`, `AGENTS.md`, `aidlc/stage-credits-rates.json` (changed by an earlier calibrate run), `patrick.json`, `rep.html`, `dashboard.html` (the sample page from this work, you can delete it), and the earlier intent's operation folder.

## Q1. [Release engineer] What should be committed and tagged?

A. One commit with this work: `aidlc-stage-credits/`, `aidlc/spaces/`, `README.md`, `docs/` and `.gitignore`. Tag it `v1.12.0`. Everything else stays uncommitted.
B. The same commit, with no tag.
C. Commit nothing. Skip the deployment; I do it myself later.
X. Other (please specify)

[Answer]: A

## Q2. [Release engineer] Should I push to `origin`?

Why it matters: pushing `main` and the tag publishes the work and starts the release workflow. It can be undone with `gh release delete`, deleting the tag and `git revert`, but a published release is visible to others. With no tag (Q1 B) only `main` is pushed.

A. Push `main` and the tag now, then watch the `test` and `release` workflows (the release job waits for your approval in GitHub).
B. Do not push. I will push myself.
X. Other (please specify)

[Answer]: A

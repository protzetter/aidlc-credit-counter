# Deployment Execution Questions

Context: there is no environment to deploy to. The release is a commit and a local tag; the existing `.github/workflows/release.yml` and `test.yml` run when you push the tag. Checks already done: 79 of 79 tests pass and `npm pack --dry-run` succeeds for 1.4.0. Tag `v1.1.0` is on GitHub; tags `v1.2.0` and `v1.3.0` and their commits exist only on this machine (not pushed).

## Q1. Which version does this release carry?

`package.json` already says 1.4.0. The export format is now v3, and v1 and v2 files still read.

A. 1.4.0 (new feature, nothing breaks for existing files and commands)
B. 2.0.0 (the export format changed)
X. Other (please specify)

[Answer]:

## Q2. What goes into the commit?

A. Everything in one commit: the code, docs and tests, plus the AI-DLC records and code knowledge base of this and the earlier intent
B. Code, docs and tests only; the AI-DLC records are left uncommitted for you to commit yourself
X. Other (please specify)

[Answer]:

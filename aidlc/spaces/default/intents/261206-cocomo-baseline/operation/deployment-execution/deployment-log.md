# Deployment Log: aidlc-stage-credits 1.7.0

Date: 2026-12-06. Target: GitHub releases of `protzetter/aidlc-credit-counter`, built by `.github/workflows/release.yml` on a pushed `v*` tag. No AWS, no environments to provision, no database.

## Decisions (deployment-execution-questions.md)

- Q1 A: one commit for the package (including the `assistant.mjs` error-message fix made after 1.6.0) and the AI-DLC records under `aidlc/spaces/`, tagged `v1.7.0`; `.kiro/` stays uncommitted.
- Q2 A: push `main` and the new tag to `origin`.

## Change during the stage

Before the release, at your request, `cocomo h` was changed from a figure per stage to one computed once per intent and split by share of lines. The workflow went back to Requirements Analysis and forward again through Code Generation and Build and Test (167 of 167 tests) before this stage was run.

## Steps

| Step | Command | Result |
|------|---------|--------|
| Stage | `git add aidlc-stage-credits aidlc/spaces` | 56 files, 4416 insertions, 206 deletions; nothing outside those two folders |
| Secrets scan of the staged changes | search for AWS keys, private keys, API keys, GitHub tokens; check for `.env`, key, credential and tarball file names | none found |
| Pre-commit check | full test suite | 167 of 167 pass |
| Commit | `git commit` | `ed2c53e` "aidlc-stage-credits 1.7.0: cocomo h, a COCOMO II manual-hours figure computed once per intent and split by share of lines, export format v5" |
| Tag | `git tag -a v1.7.0` | annotated tag on `ed2c53e` |
| Pre-push check | tag equals `package.json` version | match (1.7.0) |
| Push | `git push origin main v1.7.0` | `main` 070c22b..ed2c53e; new tag v1.7.0 |

## Pipeline runs started by the push

| Workflow | Ref | Result |
|----------|-----|--------|
| test | main | success (17 s) |
| test | v1.7.0 | success (12 s) |
| release | v1.7.0 | success (22 s); published GitHub release `v1.7.0` with `aidlc-stage-credits-1.7.0.tgz` |

## Not committed

- The 104 changed files under `.kiro/` (the AI-DLC install), as Q1 A said.
- This stage's own record files written after the commit (this log, smoke-test-results.md, health-check-report.md, the answered questions file) and the state and audit changes made since.

## Notes

- The `070c22b` documentation commit, made before this release, had already put the README text for `adjust` and `cocomo h` on `main`. The release made it true.
- The `release` job again ran straight through without waiting for an approval, although `release.yml` says the `release` environment has a required reviewer. The environment appears to have no protection rule.
- The 1.7.0 export (format v5) is refused by older versions of the tool with their usual message; v1 to v4 files are still read.

## Rollback

- Release: `gh release delete v1.7.0 --cleanup-tag` removes the release and its remote tag (also `git tag -d v1.7.0` locally). The 1.6.0 release stays available.
- Code: `git revert ed2c53e` on `main` and push; no force push needed. Users reinstall the 1.6.0 tarball.
- Data: v5 export files written by 1.7.0 are refused by 1.6.0 (it reads up to v4); v1 to v4 exports and the adjustments and rates files are read by both. A rates file with a `cocomo` block is refused by 1.6.0 (it treats `cocomo` as a scope), so remove the block before going back.

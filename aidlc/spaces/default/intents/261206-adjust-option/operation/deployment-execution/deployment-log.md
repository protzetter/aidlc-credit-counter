# Deployment Log: aidlc-stage-credits 1.6.0

Date: 2026-12-06. Target: GitHub releases of `protzetter/aidlc-credit-counter`, built by `.github/workflows/release.yml` on a pushed `v*` tag. No AWS, no environments to provision, no database.

## Decisions (deployment-execution-questions.md)

- Q1 A: one commit for the package (including the earlier uncommitted package changes) and the AI-DLC records under `aidlc/spaces/`, tagged `v1.6.0`; the root `README.md`, `.kiro/` and `aidlc/stage-credits-adjustments.json` stay uncommitted.
- Q2 A: push `main` and the new tag to `origin`.

## Steps

| Step | Command | Result |
|------|---------|--------|
| Stage | `git add aidlc-stage-credits aidlc/spaces` | 64 files, 4411 insertions, 276 deletions; nothing outside those two folders |
| Secrets scan of the staged changes | search for AWS keys, private keys, API keys, GitHub tokens; check for `.env`, key, credential and tarball file names | none found |
| Commit | `git commit` | `e8bac01` "aidlc-stage-credits 1.6.0: adjust command works out the content-adjusting multipliers with a command-line assistant" |
| Tag | `git tag -a v1.6.0` | annotated tag on `e8bac01` |
| Pre-push check | tag equals `package.json` version | match (1.6.0) |
| Push | `git push origin main v1.6.0` | `main` b7da7ab..e8bac01; new tag v1.6.0 |

## Pipeline runs started by the push

| Workflow | Ref | Result |
|----------|-----|--------|
| test | main | success (9 s) |
| test | v1.6.0 | success (12 s) |
| release | v1.6.0 | success (33 s); published GitHub release `v1.6.0` with `aidlc-stage-credits-1.6.0.tgz` |

## Not committed

- The root `README.md` (install instructions added earlier), the 104 changed files under `.kiro/` (the AI-DLC install) and `aidlc/stage-credits-adjustments.json` (your adjustments data), as Q1 A said.
- This stage's own record files written after the commit (this log, smoke-test-results.md, health-check-report.md, the answered questions file) and the state and audit changes made since.
- Records of intent `261204-complexity-estimate` written after `b7da7ab`: they were included in this commit as far as they existed; its last files (observability setup) are in it too.

## Deviations from what was expected

- The `release` job again ran straight through without waiting for an approval, although `release.yml` says the `release` environment has a required reviewer. The environment appears to have no protection rule (already noted in earlier intents).

## Rollback

- Release: `gh release delete v1.6.0 --cleanup-tag` removes the release and its remote tag (also `git tag -d v1.6.0` locally). The 1.5.0 release stays available.
- Code: `git revert e8bac01` on `main` and push; no force push needed. Users reinstall the 1.5.0 tarball.
- No data migration: `adjust` writes the same adjustments file format that 1.5.0 reads, so a file written by 1.6.0 is read by 1.5.0 unchanged (1.5.0 has no `adjust` command and ignores nothing new in the file).

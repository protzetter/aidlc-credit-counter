# Deployment Log: complexity estimate (1.4.0), released as aidlc-stage-credits 1.5.0

Target: GitHub releases of `protzetter/aidlc-credit-counter`, built by `.github/workflows/release.yml` on a pushed `v*` tag. No AWS, no environments, no database, no migrations, no dependent services, so no AWS identity check applied.

## Decision (deployment-execution-questions.md)

- Q1 A: record the release that already happened. No new commit, tag or push in this stage.

## What happened

The complexity estimate (1.4.0) was committed and released inside version 1.5.0 by the deployment of intent `261205-content-adjusted-hours`: commit `b7da7ab`, annotated tag `v1.5.0`, pushed to `origin`. There is no `v1.4.0` tag. The commit includes this intent's records (17 files under `261204-complexity-estimate`).

## Checks run in this stage

| Check | Result |
|-------|--------|
| `v1.5.0` points at `b7da7ab`, is on `origin/main`, and exists on the remote | yes |
| `package.json` at the tag | version 1.5.0 |
| `complexity.mjs` (the 1.4.0 feature) is in the tag | yes |
| GitHub release `v1.5.0` | published, not draft, not prerelease, asset `aidlc-stage-credits-1.5.0.tgz` |
| Workflow runs on the push (`test` on main and on the tag, `release` on the tag) | all completed with success |
| `npm --prefix aidlc-stage-credits test` on the current tree | 113 of 113 pass |

## Not changed

The working tree holds later uncommitted package changes (for example `src/changes.mjs`, edits to `actions.mjs`, `project.mjs`, `adjust.mjs`, tests and docs). They belong to other work and were left alone.

## Rollback

- Release: `gh release delete v1.5.0 --cleanup-tag` removes the release and the remote tag; `git tag -d v1.5.0` removes the local one. The 1.3.0 release stays available.
- Code: `git revert b7da7ab` on `main` and push; no force push needed. Users reinstall the 1.3.0 tarball.
- No data migration: 1.3.0 refuses export v3 and v4 files with a warning in `combine`; v1 and v2 exports read in both.

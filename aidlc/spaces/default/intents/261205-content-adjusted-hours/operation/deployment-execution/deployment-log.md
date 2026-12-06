# Deployment Log: aidlc-stage-credits 1.5.0

Date: 2026-11-22. Target: GitHub releases of `protzetter/aidlc-credit-counter`, built by `.github/workflows/release.yml` on a pushed `v*` tag. No AWS, no environments to provision, no database.

## Decisions (deployment-execution-questions.md)

- Q1 A: one commit for the package and both workflow records, tagged `v1.5.0`; the 1.4.0 complexity-estimate work ships inside 1.5.0, with no `v1.4.0` tag.
- Q2 A: push `main`, the two unpushed commits and their tags, and the new tag to `origin`.

## Steps

| Step | Command | Result |
|------|---------|--------|
| Secrets scan of staged paths | search for AWS keys, private keys, API keys, GitHub tokens | none found |
| Stage | `git add aidlc-stage-credits aidlc/spaces/default/codekb aidlc/spaces/default/intents/intents.json` and the 261128, 261204 and 261205 intent folders | 64 files |
| Commit | `git commit` | `b7da7ab` "aidlc-stage-credits 1.5.0: content-adjusted manual hours per stage, complexity levels, export format v4" |
| Tag | `git tag -a v1.5.0` | annotated tag on `b7da7ab` |
| Pre-push checks | tag equals `package.json` version; `npm --prefix aidlc-stage-credits test`; `npm pack --dry-run` | match; 105 of 105 pass; 13 files, 27.7 kB, no tests or records in the package |
| Push | `git push origin main v1.2.0 v1.3.0 v1.5.0` | `main` 482326e..b7da7ab; new tags v1.2.0, v1.3.0, v1.5.0 |

## Pipeline runs started by the push

| Workflow | Ref | Result |
|----------|-----|--------|
| test | main | success |
| test | v1.2.0, v1.3.0, v1.5.0 | success |
| release | v1.2.0, v1.3.0, v1.5.0 | success; each published a GitHub release |

## Not committed

- Root `README.md` (install instructions added earlier in this chat) and the AI-DLC install files under `.kiro/`: outside what Q1 named.
- This stage's own record files written after the commit (this log, smoke-test-results.md, health-check-report.md, the answered questions file) and later workflow records.

## Deviations from what was expected

- The `release` job did not wait for an approval: it ran straight through in about 25 seconds. The workflow comment says the `release` environment has a required reviewer, but no approval was requested, so the GitHub environment appears to have no protection rule set.
- GitHub marked `v1.2.0` as "Latest" because it was published last of the three; `v1.5.0` is the newest version.

## Rollback

- Release: `gh release delete v1.5.0 --cleanup-tag` removes the release and its remote tag (also `git tag -d v1.5.0` locally). The 1.3.0 release stays available.
- Code: `git revert b7da7ab` on `main` and push; no force push needed. Users who installed from the 1.5.0 tarball reinstall the 1.3.0 tarball.
- No data migration: export v4 files are read only by 1.5.0; 1.3.0 refuses them with a warning in `combine` (exit 2), and v1 to v3 exports remain readable by both.

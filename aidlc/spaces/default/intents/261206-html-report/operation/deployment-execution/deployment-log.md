# Deployment Log: aidlc-stage-credits 1.8.0

Date: 2026-12-07. Target: GitHub releases of `protzetter/aidlc-credit-counter`, built by `.github/workflows/release.yml` on a pushed `v*` tag. No AWS, no environments to provision, no database.

## Decisions (deployment-execution-questions.md)

- Q1 A: one commit for the package (including both package docs), the AI-DLC records under `aidlc/spaces/` and the root `README.md`, tagged `v1.8.0`; `patrick.json` stays uncommitted.
- Q2 A: push `main` and the new tag to `origin`.

## Steps

| Step | Command | Result |
|------|---------|--------|
| Stage | `git add aidlc-stage-credits aidlc/spaces README.md` | 35 files, 2697 insertions, 70 deletions; nothing outside those paths |
| Secrets scan of the staged changes | search for AWS keys, private keys, API keys, GitHub tokens; check for `.env`, key, credential, tarball, export and HTML file names | none found |
| Pre-commit check | full test suite | 176 of 176 pass |
| Commit | `git commit` | `c6fad86` "aidlc-stage-credits 1.8.0: report and combine write a self-contained HTML page with --html" |
| Tag | `git tag -a v1.8.0` | annotated tag on `c6fad86` |
| Pre-push check | tag equals `package.json` version | match (1.8.0) |
| Push | `git push origin main v1.8.0` | `main` b818e9f..c6fad86; new tag v1.8.0 |

## Pipeline runs started by the push

| Workflow | Ref | Result |
|----------|-----|--------|
| test | main | success (11 s) |
| test | v1.8.0 | success (10 s) |
| release | v1.8.0 | success (22 s); published GitHub release `v1.8.0` with `aidlc-stage-credits-1.8.0.tgz` |

## Not committed

- `patrick.json` (an export file of yours), as Q1 A said.
- This stage's own record files written after the commit (this log, smoke-test-results.md, health-check-report.md, the answered questions file) and the state and audit changes made since.

## Notes

- The remote printed "Bypassed rule violations for refs/heads/main: Changes must be made through a pull request." The push went through because your account can bypass the branch rule; the repository is set to require a pull request for `main`.
- Your docs commit `b818e9f` (the rate table calibration guide) was already on `main` and is part of what the release is built on.
- The `release` job again ran straight through without waiting for an approval.

## Rollback

- Release: `gh release delete v1.8.0 --cleanup-tag` removes the release and its remote tag (also `git tag -d v1.8.0` locally). The 1.7.2 release stays available.
- Code: `git revert c6fad86` on `main` and push (it needs the same bypass, or a pull request); no force push needed. Users reinstall the 1.7.2 tarball.
- Data: nothing is migrated. `--html` only writes a file the person names; export, rates and adjustments files are unchanged.

## Sources

- `build-test-results`: `aidlc/spaces/default/intents/261206-html-report/construction/build-and-test/test-results.md` (176 of 176 tests, `npm pack --dry-run` 1.8.0 with 17 files); the pre-commit check above repeated the test run.

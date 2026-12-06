# Deployment Log: aidlc-stage-credits 1.7.1

Date: 2026-12-06. Target: GitHub releases of `protzetter/aidlc-credit-counter`, built by `.github/workflows/release.yml` on a pushed `v*` tag. No AWS, no environments to provision, no database.

## Decisions (deployment-execution-questions.md)

- Q1 A: one commit for the package and the AI-DLC records under `aidlc/spaces/`, tagged `v1.7.1`; `.kiro/`, `patrick.json`, `aidlc/stage-credits-adjustments.json` and `aidlc/stage-credits-rates.json` stay uncommitted.
- Q2 A: push `main` and the new tag to `origin`.

## Steps

| Step | Command | Result |
|------|---------|--------|
| Stage | `git add aidlc-stage-credits aidlc/spaces` | 37 files, 2659 insertions, 22 deletions; nothing outside those two folders |
| Secrets scan of the staged changes | search for AWS keys, private keys, API keys, GitHub tokens; check for `.env`, key, credential, tarball and export file names | none found |
| Pre-commit check | full test suite | 169 of 169 pass |
| Commit | `git commit` | `acd7172` "aidlc-stage-credits 1.7.1: raise the built-in hours of code-generation and deployment-execution" |
| Tag | `git tag -a v1.7.1` | annotated tag on `acd7172` |
| Pre-push check | tag equals `package.json` version | match (1.7.1) |
| Push | `git push origin main v1.7.1` | `main` ed2c53e..acd7172; new tag v1.7.1 |

## Pipeline runs started by the push

| Workflow | Ref | Result |
|----------|-----|--------|
| test | main | success (12 s) |
| test | v1.7.1 | success (9 s) |
| release | v1.7.1 | success (29 s); published GitHub release `v1.7.1` with `aidlc-stage-credits-1.7.1.tgz` |

## Not committed

- `.kiro/` (104 changed files, the AI-DLC install), `patrick.json`, `aidlc/stage-credits-adjustments.json` and `aidlc/stage-credits-rates.json`, as Q1 A said.
- This stage's own record files written after the commit (this log, smoke-test-results.md, health-check-report.md, the answered questions file) and the state and audit changes made since.

## Notes

- The release changes the default manual-hours figures for everyone without a rates file: `code-generation` and `deployment-execution` in express, poc, refactor and default grow 5.6 times, and `combine` of older exports gives the new hours.
- The project rates file here replaces the built-in table, so this project's reports do not change.
- The `release` job again ran straight through without waiting for an approval, although `release.yml` says the `release` environment has a required reviewer.

## Rollback

- Release: `gh release delete v1.7.1 --cleanup-tag` removes the release and its remote tag (also `git tag -d v1.7.1` locally). The 1.7.0 release stays available.
- Code: `git revert acd7172` on `main` and push; no force push needed. Users reinstall the 1.7.0 tarball.
- Data: nothing is migrated. File formats are unchanged, so no export or rates file needs to change.

## Sources

- `build-test-results`: `aidlc/spaces/default/intents/261206-rate-table-update/construction/build-and-test/test-results.md` (169 of 169 tests, `npm pack --dry-run` 1.7.1 with 16 files, the table of built-in values); the pre-commit check above repeated the test run.

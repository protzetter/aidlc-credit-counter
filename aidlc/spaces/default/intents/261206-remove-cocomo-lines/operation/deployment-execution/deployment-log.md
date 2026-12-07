# Deployment Log: aidlc-stage-credits 1.7.2

Date: 2026-12-06. Target: GitHub releases of `protzetter/aidlc-credit-counter`, built by `.github/workflows/release.yml` on a pushed `v*` tag. No AWS, no environments to provision, no database.

## Decisions (deployment-execution-questions.md)

- Q1 A: one commit for the package (including both package docs), the AI-DLC records under `aidlc/spaces/` and the root `README.md` (which carries your Kiro CLI paragraph), tagged `v1.7.2`; `patrick.json` stays uncommitted.
- Q2 A: push `main` and the new tag to `origin`.

## Steps

| Step | Command | Result |
|------|---------|--------|
| Stage | `git add aidlc-stage-credits aidlc/spaces README.md` | 29 files, 2233 insertions, 49 deletions; nothing outside those paths |
| Secrets scan of the staged changes | search for AWS keys, private keys, API keys, GitHub tokens; check for `.env`, key, credential, tarball and export file names | none found |
| Pre-commit check | full test suite | 170 of 170 pass |
| Commit | `git commit` | `660200a` "aidlc-stage-credits 1.7.2: remove the cocomo h count lines from report, export and combine" |
| Tag | `git tag -a v1.7.2` | annotated tag on `660200a` |
| Pre-push check | tag equals `package.json` version | match (1.7.2) |
| Push | `git push origin main v1.7.2` | `main` e104889..660200a; new tag v1.7.2 |

## Pipeline runs started by the push

| Workflow | Ref | Result |
|----------|-----|--------|
| test | main | success (9 s) |
| test | v1.7.2 | success (11 s) |
| release | v1.7.2 | success (21 s); published GitHub release `v1.7.2` with `aidlc-stage-credits-1.7.2.tgz` |

## Not committed

- `patrick.json` (an export file of yours), as Q1 A said.
- This stage's own record files written after the commit (this log, smoke-test-results.md, health-check-report.md, the answered questions file) and the state and audit changes made since.

## Notes

- Your own commits since `v1.7.1` (`f07ae12`, `111119c`, `e104889`) were already on `main`; the release includes them. `e104889` added `aidlc/stage-credits-rates.json` and `aidlc/stage-credits-adjustments.json`, so everyone who clones the repository now gets the project rates file, which replaces the built-in hours.
- The root `README.md` was committed with your Kiro CLI paragraph about `adjust`.
- The `release` job again ran straight through without waiting for an approval.

## Rollback

- Release: `gh release delete v1.7.2 --cleanup-tag` removes the release and its remote tag (also `git tag -d v1.7.2` locally). The 1.7.1 release stays available.
- Code: `git revert 660200a` on `main` and push; no force push needed. Users reinstall the 1.7.1 tarball.
- Data: nothing is migrated; only printed lines change, so no export, rates or adjustments file needs to change.

## Sources

- `build-test-results`: `aidlc/spaces/default/intents/261206-remove-cocomo-lines/construction/build-and-test/test-results.md` (170 of 170 tests, `npm pack --dry-run` 1.7.2 with 16 files); the pre-commit check above repeated the test run.

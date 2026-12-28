# Deployment Log: 261225-hours-explanation

## Decisions
- Q1 A: one commit, version 1.14.0, tag v1.14.0, everything else left uncommitted.
- Q2 C: do not integrate the 3 Dependabot commits on origin/main.
- Q3 B: no push.

## Actions
- Version bumped to 1.14.0 (package.json, dashboard/package.json, package-lock.json, test/cli.test.mjs, docs/estimation_user_manual.md).
- Commit `5f0b2bc` on local `main` (76 files).
- Annotated tag `v1.14.0` on `5f0b2bc`. Local only.

## Not done
- No push. Local `main` is 3 commits behind `origin/main` (`dfa233b`, `fd8dd99`, `b15b669`: vite 6.4.6 to 8.4.6, plugin-react, dependabot.yml). A push would be refused until integrated.
- No GitHub release.

## Left uncommitted
`.gitignore`, `.kiro/tools/data/root-blocks/gitignore`, `AGENTS.md`, `aidlc/stage-credits-rates.json`, `.kiro/bots/`, `patrick.json`, `rep.html`, `dashboard.html`.

## Rollback
`git tag -d v1.14.0` and `git reset --soft HEAD~1`.

## Manual steps to publish
1. Integrate `origin/main` (rebase or merge).
2. Reinstall and rebuild the dashboard with vite 8, then run the tests.
3. Move the tag if the commit changed: `git tag -fa v1.14.0`.
4. `git push origin main` then `git push origin v1.14.0`. Approve the release job in GitHub.

## Upstream
Build result: `build-test-results` (Build and Test: 267 of 267 pass).

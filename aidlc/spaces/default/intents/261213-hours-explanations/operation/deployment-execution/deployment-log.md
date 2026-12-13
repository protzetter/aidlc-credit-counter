# Deployment Log: aidlc-stage-credits 1.10.0

## Decisions (from `deployment-execution-questions.md`)

- **Q1: A.** One commit holds the package (including both package docs), the AI-DLC records and code knowledge base under `aidlc/spaces/`, and the root `README.md`, tagged `v1.10.0`. The files not from this work stayed uncommitted: `.gitignore`, `AGENTS.md`, `.kiro/tools/data/root-blocks/gitignore`, `.github/agents/`, `.github/hooks/`, `.github/skills/`, `.kiro/skills/impeccable/`, `patrick.json` and `rep.html`.
- **Q2: A.** `main` and the tag were pushed to `origin`.

## Steps

| Step | Result |
|---|---|
| Pre-check | `main` level with `origin/main` at `b25269f` (`v1.9.0`); Build and Test 204 of 204; `npm pack --dry-run` 1.10.0 with 19 files |
| Staging | `git add aidlc-stage-credits aidlc/spaces README.md`: 51 files, nothing outside those paths |
| Secrets scan of the staged changes | Searched for AWS keys, private keys, API keys and GitHub tokens, and checked for `.env`, key, credential, tarball, export and HTML file names. None found. The matches were the test fixture name `secret-rates.json` (a test checking that paths stay out of the block) and the earlier intent's log describing this scan. |
| Commit | `49b8931` "aidlc-stage-credits 1.10.0: explain the manual and COCOMO hours at the end of report and combine" |
| Tag | `v1.10.0` (annotated) |
| Push | `b25269f..49b8931 main`, new tag `v1.10.0`. The remote printed "Bypassed rule violations: Changes must be made through a pull request". |
| Workflows | `test` on `main` passed (11 s), `test` on `v1.10.0` passed (21 s), `release` on `v1.10.0` passed (27 s) |
| Release | `v1.10.0` published 2026-12-13T14:18:05Z, not a draft, asset `aidlc-stage-credits-1.10.0.tgz` (61,565 bytes) |

## Rollback

- Delete the release and the tag: `gh release delete v1.10.0 --yes`, then `git push origin :refs/tags/v1.10.0` and `git tag -d v1.10.0`.
- Revert the code on `main`: `git revert 49b8931`, then push.
- Users can stay on, or go back to, `v1.9.0`. Every figure, option and file format is unchanged, so 1.9.0 reads the same records and exports. Only the explanation block is gone.

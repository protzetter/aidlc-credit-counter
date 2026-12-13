# Deployment Log: aidlc-stage-credits 1.9.0

## Decisions (from `deployment-execution-questions.md`)

- **Q1: A.** One commit holds the package (including both package docs), the AI-DLC records under `aidlc/spaces/` and the root `README.md`, tagged `v1.9.0`. The files the person changed (`.gitignore`, `AGENTS.md`, `.kiro/tools/data/root-blocks/gitignore`, `patrick.json`, `rep.html`) were left uncommitted.
- **Q2: A.** `main` and the tag were pushed to `origin`.

## Steps

| Step | Result |
|---|---|
| Pre-check | `main` level with `origin/main` at `1041076`; Build and Test 185 of 185; `npm pack --dry-run` gives 1.9.0 with 18 files |
| Staging | `git add aidlc-stage-credits aidlc/spaces README.md`; 42 files |
| Secrets scan of the staged changes | Searched for AWS keys, private keys, API keys and GitHub tokens, and checked for `.env`, key, credential, tarball, export and HTML file names. None found (the only match was a sentence in an earlier intent's log describing this scan). |
| Commit | `b25269f` "aidlc-stage-credits 1.9.0: graphs on the report and combine HTML pages" |
| Tag | `v1.9.0` (annotated) |
| Push | `1041076..b25269f main`, new tag `v1.9.0`. The remote printed "Bypassed rule violations: Changes must be made through a pull request" (the owner may bypass it). |
| Workflows | `test` on `main` passed (11 s), `test` on `v1.9.0` passed (15 s), `release` on `v1.9.0` passed (27 s) |
| Release | `v1.9.0` published 2026-12-13T10:17:05Z, not a draft, asset `aidlc-stage-credits-1.9.0.tgz` (57,137 bytes) |

## Rollback

- Delete the release and the tag: `gh release delete v1.9.0 --yes`, then `git push origin :refs/tags/v1.9.0` and `git tag -d v1.9.0`.
- Revert the code on `main`: `git revert b25269f`, then push.
- Users can stay on, or go back to, `v1.8.0`. The text output and every file format are unchanged, so 1.8.0 reads the same records and exports.

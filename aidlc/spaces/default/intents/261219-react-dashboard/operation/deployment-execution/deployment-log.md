# Deployment Log: aidlc-stage-credits 1.12.0

## Decisions (from `deployment-execution-questions.md`)

- **Q1: A.** One commit holds this work: `aidlc-stage-credits/`, `aidlc/spaces/`, `README.md`, `docs/` and `.gitignore`. It is tagged `v1.12.0`. Everything else stayed uncommitted.
- **Q2: A.** `main` and the tag were pushed to `origin`.

## Steps

| Step | Result |
|---|---|
| Pre-check | `main` level with `origin/main` at `1651fc7` (`v1.11.0`). Build and Test: 237 of 237. `npm pack --dry-run` lists 1.12.0 with 23 files, including `dashboard/dist/app.js` and `app.css`. |
| Staging | `git add aidlc-stage-credits aidlc/spaces README.md docs .gitignore`: 60 files. Nothing from the earlier intent's `operation/` folder was staged. |
| Secrets scan | Searched the files being committed for AWS keys, private keys, GitHub, Slack and API tokens. None found. |
| Commit | `30b01d7` "aidlc-stage-credits 1.12.0: React dashboard with progress per intent (dashboard command)" |
| Tag | `v1.12.0` (annotated) |
| Push | `1651fc7..30b01d7 main`, new tag `v1.12.0`. The remote printed "Bypassed rule violations: Changes must be made through a pull request". |
| Workflows | `test` on `main` passed (15 s), `test` on `v1.12.0` passed (19 s), `release` on `v1.12.0` passed (34 s) |
| Release | `v1.12.0` published 2026-12-19T14:55:17Z, not a draft, asset `aidlc-stage-credits-1.12.0.tgz` (150,523 bytes, sha256 `5cf0058a...b567b`) |

## Left uncommitted on purpose

`.github/agents/`, `.github/hooks/`, `.github/skills/`, `.impeccable/`, `.kiro/skills/impeccable/`, `.kiro/tools/data/root-blocks/gitignore`, `AGENTS.md`, `aidlc/stage-credits-rates.json`, `patrick.json`, `rep.html`, `dashboard.html` (the sample page, can be deleted) and the earlier intent's `operation/` folder.

Note: the committed `.gitignore` also carries the `impeccable` ignore block and the `repos.local.json` line that were already in the working copy, together with the `node_modules/` line this work needed.

## Rollback

- Delete the release and the tag: `gh release delete v1.12.0 --yes`, then `git push origin :refs/tags/v1.12.0` and `git tag -d v1.12.0`.
- Revert the code on `main`: `git revert 30b01d7`, then push.
- Users can go back to `v1.11.0`. The `dashboard` command is new and changes no earlier command, so 1.11.0 reads the same files as before.

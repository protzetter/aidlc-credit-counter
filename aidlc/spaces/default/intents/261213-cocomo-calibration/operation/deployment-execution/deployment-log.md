# Deployment Log: aidlc-stage-credits 1.11.0

## Decisions (from `deployment-execution-questions.md`)

- **Q1: A.** One commit holds this work, the package docs, the root `README.md` and the records under `aidlc/spaces/`. It also includes the `src/html.mjs` and `test/html.test.mjs` changes from 15:22. It is tagged `v1.11.0`. Files not from this work stayed uncommitted.
- **Q2: A.** `main` and the tag were pushed to `origin`.

## Steps

| Step | Result |
|---|---|
| Pre-check | `main` level with `origin/main` at `49b8931` (`v1.10.0`); Build and Test 224 of 224; `npm pack --dry-run` 1.11.0 with 19 files |
| Staging | `git add aidlc-stage-credits aidlc/spaces README.md`: 56 files, nothing outside those paths. `aidlc/stage-credits-rates.json` was not staged. |
| Secrets scan of the staged changes | Searched for AWS keys, private keys, API keys and GitHub tokens, and checked for `.env`, key, credential, tarball, export and HTML file names. None found. The only match was the earlier intent's log describing this scan. |
| Commit | `1651fc7` "aidlc-stage-credits 1.11.0: calibrate the COCOMO estimate to the manual hours per scope" |
| Tag | `v1.11.0` (annotated) |
| Push | `49b8931..1651fc7 main`, new tag `v1.11.0`. The remote printed "Bypassed rule violations: Changes must be made through a pull request". |
| Workflows | `test` on `main` passed (10 s), `test` on `v1.11.0` passed (12 s), `release` on `v1.11.0` passed (26 s) |
| Release | `v1.11.0` published 2026-12-13T16:40:12Z, not a draft, asset `aidlc-stage-credits-1.11.0.tgz` (68,666 bytes) |

## Found after the push

`aidlc/stage-credits-rates.json` now carries a `cocomo.factors` block: bugfix 6.579674758, express 0.2444175687, refactor 0.1535255802.
- The file was last written at 17:18:34.
- It was unchanged (same hash) at the end of the Build and Test checks.
- None of the conductor's commands in this stage wrote it. Every `calibrate --yes` the conductor ran used `--rates-file` on a scratch copy.
- It is not in the release commit, and it stays as it is until the person decides.

## Rollback

- Delete the release and the tag: `gh release delete v1.11.0 --yes`, then `git push origin :refs/tags/v1.11.0` and `git tag -d v1.11.0`.
- Revert the code on `main`: `git revert 1651fc7`, then push.
- Users can go back to `v1.10.0`. Without `factor`, `factors` or `lines` in the rates file, 1.11.0 gives the same text as 1.10.0. A rates file that holds the new keys is refused by 1.10.0 as an unknown `cocomo` key, so remove those keys first.

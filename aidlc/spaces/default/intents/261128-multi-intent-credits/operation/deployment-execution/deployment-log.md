# Deployment Log

Release 1.2.0 of `aidlc-stage-credits`: the report covers all intents, as one table grouped by intent with a subtotal for each. No Deployment Pipeline was designed for this intent (it was skipped, because the release pipeline from the earlier work covers it unchanged), so the pipeline used is `.github/workflows/release.yml` as it is. Inputs: Build and Test results (`build-test-results`, the file `test-results.md`; 56 of 56 passing) and the person's answers in `deployment-execution-questions.md` (Q1: commit on `main`, create the tag locally and give the push commands; Q2: the table change goes out as 1.2.0).

## What Happened in This Stage

1. First pass: version 1.1.0 was checked, packed, smoke tested, committed as `482326e` and tagged `v1.1.0` locally; the person pushed `main` and `v1.1.0` to GitHub.
2. The person then asked for the table to be grouped with subtotals. That reopened Code Generation and Build and Test and was built there (FR2.4).
3. On returning here I found with `git ls-remote` that `v1.1.0` is on GitHub. A pushed tag is not moved, so the change was versioned as 1.2.0 (the person's choice).

## Steps Done Here (1.2.0)

| Step | Result |
|---|---|
| Bump `aidlc-stage-credits/package.json` to 1.2.0 and the version assertion in `test/cli.test.mjs` | done |
| Version check: package version against tag `v1.2.0` | OK |
| Tests: `npm test --prefix aidlc-stage-credits` | 56 of 56 pass |
| Pack: `npm pack` into a scratch folder | `aidlc-stage-credits-1.2.0.tgz` |
| Smoke test: install the tarball into a scratch folder, run `--help` | exit 0 (see `smoke-test-results.md`) |
| Remove the scratch folder | done; nothing left in the project |
| Commit on `main` | done (see the final commit line below) |
| Tag `v1.2.0` created locally | done |

## Remote State

- `origin` is `https://github.com/protzetter/aidlc-credit-counter.git`. `v1.1.0` and commit `482326e` are already there. Nothing of 1.2.0 has been pushed.

## Steps Left for the Person

1. Push the work and the tag:

```
git push origin main
git push origin v1.2.0
```

2. The tag starts the release workflow: the test job runs, then the release job waits for the reviewer's approval in the `release` environment, smoke tests the tarball and creates the release `v1.2.0` with the tarball attached.
3. People install from the tarball attached to the release.

## Database Migrations

None: the tool has no database.

## Rollback

If 1.2.0 turns out to be bad, people go back to the 1.1.0 release (still available), and the 1.2.0 release is marked "do not use" without deleting its tag; see `rollback-runbook.md` in the earlier intent's Deployment Pipeline record.

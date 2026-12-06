# Alarms

No CloudWatch alarms and no SNS topics: there is no AWS account in this project. The signal is GitHub's own failed-run notification.

| Alarm | Condition | Severity | Routed to | Response |
|-------|-----------|----------|-----------|----------|
| Test failure on main | `test` workflow ends `failure` on `main` | Medium | the person who pushed, by GitHub's default failed-workflow email | fix forward or `git revert` the commit; no release until green |
| Release failure | `release` workflow ends `failure` on a `v*` tag | High | the person who pushed the tag, same email | read the failing step: tag not equal to the `package.json` version, tests, `npm pack`, or the smoke test of the packed tarball; delete the tag (`git push --delete origin <tag>`, `git tag -d <tag>`), fix, tag again |
| Release published with the wrong content | smoke test passes but the report is wrong | High | found by the person who installs it | `gh release delete <tag> --cleanup-tag`, then reinstall the previous tarball (see the rollback in `deployment-log.md`) |

Escalation: one maintainer owns the repository, so there is no on-call rotation; the owner is the only recipient. Enable "Send notifications for failed workflows only" under GitHub notification settings for Actions so these emails arrive.

Known gap: `release.yml` says the `release` environment has a required reviewer, but the last release ran straight through without an approval. Add a required reviewer in the repository's environment settings if a human check before publishing is wanted.

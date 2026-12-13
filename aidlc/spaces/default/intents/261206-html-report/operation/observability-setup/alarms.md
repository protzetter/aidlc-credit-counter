# Alarms

No CloudWatch alarms and no SNS topics: there is no AWS account in this project. The signal for the pipeline is GitHub's own failed-run notification; for `--html` it is the message on standard error and the exit code.

## Release pipeline

| Alarm | Condition | Severity | Routed to | Response |
|-------|-----------|----------|-----------|----------|
| Test failure on main | `test` workflow ends `failure` on `main` | Medium | the person who pushed, by GitHub's failed-workflow email | fix forward or `git revert` the commit; no release until green |
| Release failure | `release` workflow ends `failure` on a `v*` tag | High | the person who pushed the tag, same email | read the failing step: tag not equal to the `package.json` version, tests, `npm pack`, or the smoke test of the packed tarball; delete the tag (`git push --delete origin <tag>`, `git tag -d <tag>`), fix, tag again |
| Release published with the wrong content | smoke test passes but the tool misbehaves | High | found by the person who installs it | `gh release delete <tag> --cleanup-tag`, then reinstall the previous tarball (see the rollback in `deployment-log.md`) |

Escalation: one maintainer owns the repository, so there is no on-call rotation. Enable "Send notifications for failed workflows only" under GitHub notification settings for Actions so these emails arrive.

## The `--html` option (read by the person who runs it)

| Signal | Exit code | Meaning | What to check |
|--------|-----------|---------|---------------|
| the text report on screen and no message | 0 | the page was written | open the file; a missing page with exit 0 means `--html` was not given |
| `<file> exists; use --force to replace it.` | 1 | the file is already there; the figures were still printed | give `--force` to replace it, or choose another name |
| `Cannot write <file>: ENOENT ...` (or another system error) | 1 | the folder does not exist or the path cannot be written; the figures were still printed and nothing was written | create the folder, or check the path and its permissions |
| `--html needs a file name.` and the usage text | 1 | the option has no value | give a file name after `--html` |
| an error from the command itself (no project, no sessions, a bad rates file, no usable export) | 1 | the figures could not be computed; no page is written | fix what the message names |

A page that opens but shows `n/a` in `cocomo h`, or an empty hours block, reflects the data, not a fault of `--html`: the page holds exactly what the text output holds.

No alarm is automatic; nothing in the tool reports anywhere.

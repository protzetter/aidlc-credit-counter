# Alarms

No CloudWatch alarms and no SNS topics: there is no AWS account in this project. The signal for the pipeline is GitHub's own failed-run notification; for `adjust` it is the exit code and the message it prints.

## Release pipeline

| Alarm | Condition | Severity | Routed to | Response |
|-------|-----------|----------|-----------|----------|
| Test failure on main | `test` workflow ends `failure` on `main` | Medium | the person who pushed, by GitHub's failed-workflow email | fix forward or `git revert` the commit; no release until green |
| Release failure | `release` workflow ends `failure` on a `v*` tag | High | the person who pushed the tag, same email | read the failing step: tag not equal to the `package.json` version, tests, `npm pack`, or the smoke test of the packed tarball; delete the tag (`git push --delete origin <tag>`, `git tag -d <tag>`), fix, tag again |
| Release published with the wrong content | smoke test passes but the tool misbehaves | High | found by the person who installs it | `gh release delete <tag> --cleanup-tag`, then reinstall the previous tarball (see the rollback in `deployment-log.md`) |

Escalation: one maintainer owns the repository, so there is no on-call rotation. Enable "Send notifications for failed workflows only" under GitHub notification settings for Actions so these emails arrive.

## The `adjust` command (read by the person who runs it)

| Signal | Exit code | Meaning | What to check |
|--------|-----------|---------|---------------|
| `Nothing was sent and no file was written. Run again with --yes ...` | 0 | the consent step; nothing happened | run again with `--yes` when the list of what is sent is acceptable |
| `No assistant command is set. ...` | 1 | no `--assistant` and no `assistant` entry in the rates file | set one |
| `Assistant program "<name>" was not found.` | 1 | the program is not on the PATH | fix the name or the PATH; start it by hand first |
| `The assistant did not answer within <n> seconds and was stopped.` | 1 | it waited for input (many assistants start an interactive session) or is slow | give the assistant's non-interactive, print-only flag in `--assistant`; raise `--timeout` |
| `... exited with code <n>` or `was stopped by <signal>` | 1 | the assistant failed | run the same command by hand and read its own error (sign-in, quota, flags) |
| a message about the reply (no JSON, an unknown stage or intent, a bad multiplier) | 1 | the assistant answered, but not in the format of the prompt | no file was written; try again, or use a more capable assistant |
| the adjustments file path with `adjusted`, `limited` and `skipped` counts | 0 | success | `limited` above 0 means the assistant went outside 0.25 to 4.0 for that many stages; read the basis lines |

No alarm is automatic; nothing in the tool reports anywhere.

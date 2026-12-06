# Alarms

No CloudWatch alarms and no SNS topics: there is no AWS account in this project. The signal for the pipeline is GitHub's own failed-run notification; for `cocomo h` it is what `report` prints and the exit code.

## Release pipeline

| Alarm | Condition | Severity | Routed to | Response |
|-------|-----------|----------|-----------|----------|
| Test failure on main | `test` workflow ends `failure` on `main` | Medium | the person who pushed, by GitHub's failed-workflow email | fix forward or `git revert` the commit; no release until green |
| Release failure | `release` workflow ends `failure` on a `v*` tag | High | the person who pushed the tag, same email | read the failing step: tag not equal to the `package.json` version, tests, `npm pack`, or the smoke test of the packed tarball; delete the tag (`git push --delete origin <tag>`, `git tag -d <tag>`), fix, tag again |
| Release published with the wrong content | smoke test passes but the tool misbehaves | High | found by the person who installs it | `gh release delete <tag> --cleanup-tag`, then reinstall the previous tarball (see the rollback in `deployment-log.md`) |

Escalation: one maintainer owns the repository, so there is no on-call rotation. Enable "Send notifications for failed workflows only" under GitHub notification settings for Actions so these emails arrive.

## The `cocomo h` figure (read by the person who runs `report`)

| Signal | Exit code | Meaning | What to check |
|--------|-----------|---------|---------------|
| a `Rates file <file>: cocomo...` message (unknown field, unknown name, unknown rating, no value for a rating, or a number not above zero) | 1 | the `cocomo` block of the rates file is malformed; no figures are printed from that file | fix the field the message names, or remove the block to use the defaults |
| `n/a` on every stage and `cocomo h: n/a over 0 of <m> stages` | 0 | no lines were found: no Kiro session for the project, or nothing written outside `aidlc`, `.kiro` and `.git` | check that Kiro sessions exist for this project folder; run `artifacts` to see the changed files |
| a figure far above `manual h` | 0 | expected on small, tool-written changes (see below) | read the lines in `artifacts`; consider your own `cocomo` ratings |
| a figure that changes between runs of an unfinished intent | 0 | normal: every stage's share moves when any stage writes more lines | rerun after the intent is finished |
| `combine` shows `n/a` for a person's stages | 0 | that person's export is older than format 5 | ask them to export again with 1.7.0 or later |

Reading the figure: COCOMO II is calibrated on projects of about 2 KLOC and up. An intent of a few hundred lines is below that, and the size counts every line written (tests, documentation and whole-file rewrites included), so the figure is a rough cross-check, not a measurement.

No alarm is automatic; nothing in the tool reports anywhere.

# Alarms

There are no CloudWatch alarms and no SNS topics, because there is no AWS account in this project.

- **Release pipeline:** the signal is GitHub's own email about a failed run.
- **The tool:** the signals are the exit code, the messages on standard error, and the output itself.

## Release pipeline (unchanged)

| Alarm | Condition | Severity | Routed to | Response |
|-------|-----------|----------|-----------|----------|
| Test failure on main | `test` workflow ends `failure` on `main` | Medium | the person who pushed, by GitHub's failed-workflow email | fix forward or `git revert` the commit; no release until green |
| Release failure | `release` workflow ends `failure` on a `v*` tag | High | the person who pushed the tag, same email | read the failing step (tag not equal to the `package.json` version, tests, `npm pack`, or the tarball smoke test); delete the tag (`git push --delete origin <tag>`, `git tag -d <tag>`), fix, tag again |
| Release published with the wrong content | smoke test passes but the tool misbehaves | High | found by the person who installs it | `gh release delete <tag> --cleanup-tag`, then reinstall the previous tarball (see the rollback in `deployment-log.md`) |

Escalation: one maintainer owns the repository, so there is no on-call rotation. Turn on "Send notifications for failed workflows only" under GitHub's notification settings for Actions so these emails arrive.

## Checking the explanation against the figures (new in 1.10.0)

Do this after each release, and after any change to the rates file, the COCOMO block or the adjustments file.

1. Run `aidlc-stage-credits` and read the block at the end.
2. **Hours table:** check that it names the source you expect. Built-in table, the project's rates file, or the file given with `--rates-file`.
3. **COCOMO figures:** for an intent, the COCOMO figure in "Inputs per intent" should equal that intent's subtotal `cocomo h` in the table. The figures summed should equal the TOTAL `cocomo h`, within rounding.
4. **COCOMO settings:** if you changed a rating, it should be listed under COCOMO, and B or the multiplier product should have moved.
5. **Complexity:** an intent you know has requirements traceability should show points and a level, not `no complexity`.

| What you see | Likely cause | What to do |
|--------------|--------------|------------|
| "Hours table: the built-in table" though you have a rates file | the file holds only `cocomo`, `assistant` or `complexity` (the block says so), or it is not at `aidlc/stage-credits-rates.json` | check the file's place and that it has scopes |
| `lines: none` for an intent that wrote code | its stage is still open (an open window ends at the last audit event), or the writes were outside the project, or only under `aidlc/`, `.kiro/` or `.git/` | close the stage and run again; this is the known line-count rule |
| `no complexity` for an intent | no `inception/requirements-analysis/traceability.json`, or it has no IDs | nothing, unless the intent should have one |
| Adjustments say "none" though you have an adjustments file | it is not at `aidlc/stage-credits-adjustments.json`, or `--no-llm-adjust` was given | check the path and the options |
| An intent's figure differs from its subtotal by more than rounding | a fault | report it with the text output |

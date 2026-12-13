# Alarms

There are no CloudWatch alarms and no SNS topics, because there is no AWS account in this project.

- **Release pipeline:** the signal is GitHub's own email about a failed run.
- **The page:** the signals are the exit code, the messages on standard error, and what the page shows when you open it.

## Release pipeline (unchanged)

| Alarm | Condition | Severity | Routed to | Response |
|-------|-----------|----------|-----------|----------|
| Test failure on main | `test` workflow ends `failure` on `main` | Medium | the person who pushed, by GitHub's failed-workflow email | fix forward or `git revert` the commit; no release until green |
| Release failure | `release` workflow ends `failure` on a `v*` tag | High | the person who pushed the tag, same email | read the failing step (tag not equal to the `package.json` version, tests, `npm pack`, or the tarball smoke test); delete the tag (`git push --delete origin <tag>`, `git tag -d <tag>`), fix, tag again |
| Release published with the wrong content | smoke test passes but the tool misbehaves | High | found by the person who installs it | `gh release delete <tag> --cleanup-tag`, then reinstall the previous tarball (see the rollback in `deployment-log.md`) |

Escalation: one maintainer owns the repository, so there is no on-call rotation. Turn on "Send notifications for failed workflows only" under GitHub's notification settings for Actions so these emails arrive.

## Writing the page (unchanged since 1.8.0)

| Signal | Exit code | Meaning | What to check |
|--------|-----------|---------|---------------|
| the text report on screen and no message | 0 | the page was written | open the file |
| `<file> exists; use --force to replace it.` | 1 | the figures were printed, the page was not replaced | give `--force` or another name |
| `Cannot write <file>: ...` | 1 | the folder does not exist or cannot be written | create the folder or check the path |
| `--html needs a file name.` | 1 | the option has no value | give a file name |

## Checking the graphs in a browser (new in 1.9.0)

Do this once after each release, and whenever a page looks wrong. It is also the browser check that Build and Test could not run.

1. Open the page in a browser with no network (the page needs none). Every chart should draw.
2. Press a legend button on an hours chart, for example `cocomo h`. The button should show as off, those bars should disappear, and the axis should rescale so the other bars fill the width. Press it again and everything should come back.
3. Hover over a bar. Its hover text should show the name and the exact value.
4. Fold an intent's section away, then open it again.

| What you see | Likely cause | What to do |
|--------------|--------------|------------|
| A bar is missing in `cocomo h`, and the chart says "No bar means no figure." | the intent has no COCOMO figure (`n/a` in the text report) | nothing; this is the data |
| An intent has no timeline, or an empty one | its audit has no stage windows | check that the intent's audit file exists; the text report says the same |
| A bar runs left of the zero line | negative hours saved (more actual time than the manual estimate) | nothing; this is the data |
| The legend buttons do nothing | scripts are turned off for local files in this browser, or a content policy blocks inline scripts | every series is still drawn; allow scripts for the file or use another browser |
| A chart differs from the text report | a fault | compare with the text report, which is authoritative, and report it with both outputs |

# Observability Setup Questions

Context: `aidlc-stage-credits` is a command-line tool that runs on a person's own machine. It has no server, no AWS resources and no telemetry. The only thing running remotely is the GitHub release pipeline (`test.yml` and `release.yml`); Deployment Execution checked that the `v1.7.0` runs succeeded. The new `cocomo h` figure is computed locally while `report`, `export` or `combine` runs; it sends nothing anywhere and writes no logs. A bad `cocomo` block in the rates file stops the command with a message that names the file and the field (exit code 1), and that message and the exit code are the only signals. There are no design artifacts from NFR Design or Infrastructure Design, because the express plan skips them.

In the previous two intents you chose a light setup for the release pipeline only (no CloudWatch). Nothing about the release pipeline has changed.

## Q1. What does this stage do?

A. Repeat the light setup for the release pipeline, with one addition for `cocomo h`: how to tell the figure is present and sane from the report, the count line and the export, and what to check when it shows `n/a` or an error
B. Skip the stage: there is no deployed service to observe (the stage's own rule for this case); nothing is written except this note
X. Other (please specify)

[Answer]: A

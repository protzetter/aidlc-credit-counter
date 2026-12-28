# Observability Setup Questions

Context:

- `aidlc-stage-credits` is a command-line tool that runs on a person's own machine. It has no server, no AWS resources and no telemetry.
- The only thing that runs remotely is the GitHub release pipeline (`test.yml` and `release.yml`). Deployment Execution checked that the `v1.11.0` runs succeeded.
- The calibration is a set of numbers in the rates file. They can drift as intents are added, and a scope resting on few intents can give an odd factor (bugfix 6.58 today).
- There are no design artifacts from NFR Design or Infrastructure Design, because the express plan skips them.

In the previous intents you chose a light setup for the release pipeline only (no CloudWatch). Nothing about the release pipeline has changed.

## Q1. What does this stage do?

A. Repeat the light setup for the release pipeline, with one addition for the calibration: when to rerun `calibrate`, how to tell the factors have drifted or rest on too few intents, and what to do then
B. Skip the stage: there is no deployed service to observe (the stage's own rule for this case); nothing is written except this note
X. Other (please specify)

[Answer]: A

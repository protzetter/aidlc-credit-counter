# Code Generation Plan Approval

AI-DLC built this plan without asking because plan approval is off for this
piece of work. This file is the record and asks nothing; to look at a plan
before it is built, ask in chat.

## Plan Approval

Built without asking: plan approval is off for this piece of work (from scope express).

- Builds: a COCOMO correction factor (`cocomo.factor` and per-scope `cocomo.factors`), a `cocomo.lines` setting (`gross` or `net`), and a new `calibrate` command that fits one factor per scope to the...
- Touches: `aidlc-stage-credits/src/` (`cocomo.mjs`, `changes.mjs`, `intents.mjs`, `actions.mjs`, `cli.mjs`, `explain.mjs`, `rates.mjs`, `project.mjs`), `test/` (new `calibrate.test.mjs`; additions t...
- Tests: about 18 new unit tests (at least one per requirement); the existing suite stays green

Full plan: aidlc/spaces/default/intents/261213-cocomo-calibration/construction/code-generation/code-generation-plan.md
Test instructions: aidlc/spaces/default/intents/261213-cocomo-calibration/construction/code-generation/unit-test-instructions.md

[Approval Fingerprint]: sha256:v3:597ddccf96124fc956cf71b9ecd89c15eac3fd9524d665f1078c074acc109854
[Planned Source]: 5e5294822e79da5bf33c8e68674a459315ee71a5b95f01677f751ac049ef1e91


[Answer]: Plan approval off

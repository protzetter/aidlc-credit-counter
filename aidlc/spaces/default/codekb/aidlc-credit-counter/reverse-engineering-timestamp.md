# Reverse Engineering Timestamp

## Run Record

- Date: 2026-11-28
- Commit: f7de3cf0e00d90a163bab8ff9eedaa85d6842bcc

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: hours-saved-estimates
fingerprint: f5b4167298ca5b401705cef228d0499610701a15
analyzed:
  paths:
    - aidlc-stage-credits/src/
    - aidlc-stage-credits/test/
  components:
    - lib.mjs
    - intents.mjs
    - project.mjs
    - exportfile.mjs
    - actions.mjs
    - cli.mjs
    - actions.test.mjs
    - cli.test.mjs
    - credits.test.mjs
    - exportfile.test.mjs
    - figures.test.mjs
    - intents.test.mjs
    - project.test.mjs
shallow:
  paths:
    - ./
    - aidlc-stage-credits/bin/
    - aidlc-stage-credits/package.json
    - aidlc-stage-credits/README.md
    - aidlc-stage-credits/SKILL.md
    - aidlc/spaces/default/intents/intents.json
    - .github/workflows/
```

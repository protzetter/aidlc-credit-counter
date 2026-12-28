# Smoke Test Results
- `npm test --prefix aidlc-stage-credits`: 267 of 267 pass (run before the commit, after the version bump).
- `git tag -l v1.14.0` lists the tag; `git log` shows it on `5f0b2bc`.
- Remote smoke test (release job, `gh release view v1.14.0`): not applicable, nothing pushed.

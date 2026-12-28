# Smoke Test Results: v1.12.0

| Check | How | Result |
|---|---|---|
| Tag matches package version | `release` workflow, job `test` | Passed |
| Test suite on the tag | `release` workflow, `npm test` (237 tests) and the `test` workflow on `v1.12.0` and on `main` | Passed |
| Packed tarball installs and runs | `release` workflow: `npm pack`, install into an empty project, `npx aidlc-stage-credits --help` | Passed |
| Release asset | `gh release view v1.12.0` | `aidlc-stage-credits-1.12.0.tgz`, 150,523 bytes, uploaded |
| Dashboard command from the working copy | `node aidlc-stage-credits/bin/aidlc-stage-credits.mjs dashboard dashboard.html --force` | `Dashboard written to dashboard.html: 15 intents.`, 0.234 s, exit 0 |

Not done: installing the published tarball and running `dashboard` from it on this project, and opening the page in a browser.

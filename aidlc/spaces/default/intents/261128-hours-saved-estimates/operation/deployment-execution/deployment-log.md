# Deployment Log

## Sources
- [Q1] Version: A (1.3.0)
- [Q2] Commit scope: A (everything in one commit)
- Build and test results: `construction/build-and-test/test-results.md`

## Target
No environment to deploy to. The release is a commit and a local tag. The existing `.github/workflows/release.yml` and `test.yml` run when the tag is pushed.

## Steps
1. `npm test` in `aidlc-stage-credits`: 68 of 68 pass.
2. `npm pack --dry-run`: succeeds for 1.3.0, 11 files, 18.8 kB.
3. Commit everything (code, docs, tests, AI-DLC records and code knowledge base).
4. Tag `v1.3.0` on that commit. Nothing is pushed.

## Rollback
Before pushing: `git tag -d v1.3.0` and `git reset --soft HEAD~1`. After pushing the tag: publish a follow-up patch version rather than rewriting the tag.

## Assumptions & Open Questions
None.

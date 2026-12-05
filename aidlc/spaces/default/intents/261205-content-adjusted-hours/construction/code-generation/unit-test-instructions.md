# Unit Test Instructions: content-adjusted manual hours

## Framework and setup

- Runner: Node's built-in `node:test` with `node:assert/strict` (Node 22 or newer). No configuration file, no packages to install. This is the existing setup; nothing changes in it.
- Run every command from the workspace root, as written.
- Git must be on the PATH for the commit-window tests. They create their own temporary repository and need no remote.

## Commands for this work

Baseline before any change (Step 1):

```
node --test aidlc-stage-credits/test/
```

Step 3, adjustment logic:

```
node --test aidlc-stage-credits/test/adjust.test.mjs
```

Step 5, data access (adjustments file, stage folders, commit windows):

```
node --test aidlc-stage-credits/test/artifacts.test.mjs
```

Step 7, report table and headline:

```
node --test aidlc-stage-credits/test/hours.test.mjs aidlc-stage-credits/test/intents.test.mjs
```

Step 9, export v4:

```
node --test aidlc-stage-credits/test/exportfile.test.mjs
```

Step 11, actions (report, export, combine, artifacts):

```
node --test aidlc-stage-credits/test/actions.test.mjs aidlc-stage-credits/test/artifacts.test.mjs
```

Step 13, command line:

```
node --test aidlc-stage-credits/test/cli.test.mjs
```

Step 14, the whole package suite, once, to keep the existing tests green:

```
node --test aidlc-stage-credits/test/
```

## Expected coverage

- Minimal strategy: at least one test per requirement (FR1 to FR7 sub-requirements, NFR1 to NFR5), and a happy-path test for each changed component (`adjust.mjs`, the `project.mjs` readers, `intents.mjs` formatting, `exportfile.mjs` v4, the actions, the CLI). About 14 new tests.
- The express scope sets no line-coverage floor. All 79 existing tests stay green; only their expected table lines change, to add the new columns.

## Mocking and stubbing

- No mocks of Node modules. As in the existing tests, every function takes its folders as arguments: use `mkdtempSync` folders under the OS temp directory created by `node:fs`, and remove them in `after`/`t.after`.
- No network and no LLM: the adjustment comes from a JSON file the test writes.
- Git: initialise a repository in the temp folder with `execFileSync('git', [...])`, set `user.name`/`user.email` locally in that repository, and set `GIT_AUTHOR_DATE` and `GIT_COMMITTER_DATE` in the child environment so commit times are fixed.

## Test data

- Audit text built inline with the existing block format (`**Timestamp**:`, `**Event**: STAGE_STARTED|STAGE_COMPLETED`, `**Stage**:`), with fixed ISO times so windows are known.
- Adjustments files written inline, for example `{"format_version":1,"intents":{"i1":{"code-generation":{"multiplier":1.5,"basis":["construction/code-generation/plan.md"]}}}}`.
- The anonymized fixtures under `test/fixtures/real-sample/` are not changed.

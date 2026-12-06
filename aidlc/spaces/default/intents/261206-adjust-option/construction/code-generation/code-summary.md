# Code Summary: `adjust` command (aidlc-stage-credits 1.6.0)

## What was built

`aidlc-stage-credits adjust` gathers the same per-stage evidence as `artifacts` (file names, counts, commits; no file contents), asks a command-line assistant for one multiplier per stage, checks the reply and writes the adjustments file. Without `--yes` it only prints what would be sent and stops. `report`, `export` and `combine` read the file as before.

## Files created (in `aidlc-stage-credits/`)

- `src/assistant.mjs`: `splitCommand` (split on spaces, no shell, empty refused), `buildPrompt` (fixed text with the evidence, the meaning of 1.0, the limits 0.25 to 4.0 and the reply format), `runAssistant` (`spawnSync`, prompt on standard input, time limit, messages for a missing program, a failing exit and a time-out).
- `test/assistant.test.mjs`, `test/fake-assistant.mjs` (the stand-in assistant: JSON, JSON in prose, unknown stage, empty output, plain text, failing exit, long sleep, argument echo).

## Files modified

- `src/actions.mjs`: `runArtifacts` split into `pickIntents`, `collectStageEvidence` and `formatEvidence` (its output is unchanged, covered by an exact-text test); new `runAdjust`.
- `src/adjust.mjs`: `extractReply`, `mergeAdjustments`, `serializeAdjustments`, and a `keepBasis` option on `parseAdjustments`.
- `src/project.mjs`: `writeAdjustments` (temporary file, then rename); `keepBasis` on `loadAdjustments`.
- `src/rates.mjs`: optional top-level `assistant` (text or list).
- `src/cli.mjs`: the `adjust` action with `--intent`, `--all`, `--adjust-file`, `--rates-file`, `--assistant`, `--timeout`, `--yes`; `USAGE` updated.
- `package.json` (version 1.6.0; test script now `node --test test/*.test.mjs` so the fake assistant is not run as a test), `README.md`, `SKILL.md` (the hand route stays for a person who asks for it), and the `actions`, `adjust` and `cli` tests.

## Key decisions

- `parseAdjustments` still drops `basis` for `report`, `export` and `combine`; `adjust` reads the existing file with `keepBasis` so a rewrite does not strip the reasons of hand-written entries it keeps.
- A file named with `--adjust-file` that does not exist yet is created; an existing invalid file stops `adjust` before the assistant starts.
- With no stage that has a readable artifact, `adjust` exits 1 and says nothing was sent.
- A rates file that holds only `assistant` keeps the built-in rates (added after the build, so setting the command in the rates file does not zero the manual hours); a rates file with scopes replaces them, as always.

## Test coverage

138 tests, all passing: the 113 existing plus 25 new (6 in `assistant.test.mjs`, 6 in `adjust.test.mjs`, 12 in `actions.test.mjs`, 1 in `cli.test.mjs`), then 1 assertion block added to an existing assistant test for the rates rule above. Every requirement FR1 to FR7 and NFR1 to NFR6 has a test or a file it is met in (see `traceability.json`). `npm pack --dry-run` builds `aidlc-stage-credits-1.6.0.tgz` with 15 files.

## Tests written but not run

- No real assistant and no network call was made: every test uses `test/fake-assistant.mjs`. How a real assistant (for example `kiro-cli` or `claude`) answers the prompt has not been tried.
- No run on Windows.

## Deviations from the plan

- The `package.json` test script changed to `node --test test/*.test.mjs` (the plain form would try to run the fake assistant as a test).
- More tests than the roughly 16 planned (25 new).
- The rates-file rule above (assistant-only file keeps the built-in rates) was added after the build; the plan did not mention it.
- `SKILL.md` step 5 of the hand route still tells Kiro to ask before changing an existing entry; it only applies to hand writing.

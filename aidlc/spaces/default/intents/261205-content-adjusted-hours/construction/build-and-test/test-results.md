# Test Results: content-adjusted manual hours

Run on 2026-11-22, Node 22.22.3, macOS, workspace root `/Users/patrickrotzetter/dev/aidlc-credit-counter`.

## Build

| Command | Exit | Result |
|---------|------|--------|
| `node --check` on each of `aidlc-stage-credits/src/*.mjs` (9 files) and `bin/aidlc-stage-credits.mjs` | 0 | Pass, no syntax errors |

## Unit tests (commands from `construction/code-generation/unit-test-instructions.md`, each distinct command run once)

| Command | Exit | Tests | Pass | Fail |
|---------|------|-------|------|------|
| `node --test aidlc-stage-credits/test/` (Steps 1 and 14) | 1 | 0 run | 0 | 1 (loader error) |
| `node --test aidlc-stage-credits/test/adjust.test.mjs` | 0 | 6 | 6 | 0 |
| `node --test aidlc-stage-credits/test/artifacts.test.mjs` | 0 | 7 | 7 | 0 |
| `node --test aidlc-stage-credits/test/hours.test.mjs aidlc-stage-credits/test/intents.test.mjs` | 0 | 26 | 26 | 0 |
| `node --test aidlc-stage-credits/test/exportfile.test.mjs` | 0 | 12 | 12 | 0 |
| `node --test aidlc-stage-credits/test/actions.test.mjs aidlc-stage-credits/test/artifacts.test.mjs` | 0 | 33 | 33 | 0 |
| `node --test aidlc-stage-credits/test/cli.test.mjs` | 0 | 7 | 7 | 0 |

### Failure and in-stage fix (rung 1, attempt 1 of 2)

- **Failure:** `node --test aidlc-stage-credits/test/` exits 1 with `Error: Cannot find module '/Users/patrickrotzetter/dev/aidlc-credit-counter/aidlc-stage-credits/test'` (`MODULE_NOT_FOUND`). No test ran. Node 22 treats a bare folder argument as a module path, not a folder to search.
- **Root cause:** the full-suite command written in the test instructions, not the code. The same command fails on the unchanged tree. Every test passes under the per-file commands.
- **Fix in this stage's remit (test command):** run the suite the way the package script and CI do: `npm --prefix aidlc-stage-credits test` (`node --test` from the package folder, which finds every `*.test.mjs`). `build-instructions.md` records it. The approved `unit-test-instructions.md` was not edited.
- **Re-run:** `npm --prefix aidlc-stage-credits test`, exit 0: 105 tests, 105 pass, 0 fail, 0 skipped. `node --test "aidlc-stage-credits/test/*.test.mjs"` gave the same 105 of 105 during Code Generation.

## Full suite

- 105 tests (79 existing before this work, 26 new), 105 pass, 0 fail, 0 skipped, 0 cancelled.
- Coverage: no coverage tool is configured and the express scope sets no line-coverage floor, so no coverage report was produced.

## Real-data smoke runs

| Command | Exit | Result |
|---------|------|--------|
| `node aidlc-stage-credits/bin/aidlc-stage-credits.mjs --intent 261205-content-adjusted-hours` | 0 | Headline with the adjusted figures; table with `adj manual h` and `adj saved h`, equal to the rate-table figures (no adjustments file yet) |
| `node aidlc-stage-credits/bin/aidlc-stage-credits.mjs artifacts` | 0 | Files per stage; `no readable artifact` for the three bootstrap stages |

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|-----------|--------|----------|--------|----------|--------------|---------|
| TC-STRATEGY-1 | `code-generation-plan.md` Testing Contract, strategy_volume 1 | One verifiable test per requirement (24 FR sub-requirements, 5 NFRs) | 29 of 29 IDs have a test whose name carries the ID | Test names in the runs above; `cross-unit-traceability.md` | build-and-test | Met |
| TC-STRATEGY-2 | Testing Contract, strategy_volume 2 | At least one happy-path test per changed component | `adjust.mjs`, `project.mjs` readers, `intents.mjs` output, `exportfile.mjs` v4, `actions.mjs`, `cli.mjs`: each has a passing happy-path test | `adjust.test.mjs`, `artifacts.test.mjs`, `hours.test.mjs`, `exportfile.test.mjs`, `actions.test.mjs`, `cli.test.mjs` | build-and-test | Met |
| TC-SCOPE-1 | Testing Contract, scope_floor 1 | Existing suite stays green | 79 existing tests pass (105 total, 0 fail) | `npm --prefix aidlc-stage-credits test`, exit 0 | build-and-test | Met |
| NFR2-CHECK | `requirements.md` NFR2 | No dependencies, no network calls | `package.json` has none; no `fetch(` or `http` in `src/` or `bin/` | `artifacts.test.mjs` NFR2 test, pass | build-and-test | Met |

<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations

- 2026-12-30 Shell writes: two files were written through the shell by mistake (the hand-made fixture sessions under test/fixtures/claude-sample/claude-root, and one in-place edit of src/prices.mjs); content is correct and checked by tests. Other deviations from the plan: lib.mjs formatReport is kept for the credits-only table and export uses the new formatStageUsage in intents.mjs; the pico-dollar export fields are named claude_pico_dollars (not claude_dollars); combine adds Claude Code columns only when an export carries them; end-to-end Claude Code tests are in the new test/claude-usage.test.mjs.
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->

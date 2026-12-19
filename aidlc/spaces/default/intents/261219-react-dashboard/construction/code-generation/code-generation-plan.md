# Code Generation Plan: React dashboard

## Summary

- Builds: a `dashboard` command that writes one offline HTML page (React app plus embedded data) with all intents, a progress bar per intent and per-stage detail
- Touches: `aidlc-stage-credits/src/` (progress.mjs, dashboard.mjs, actions.mjs, cli.mjs), a new `aidlc-stage-credits/dashboard/` React project with its committed build, tests, docs, `.gitignore`
- Tests: 13 requirement-driven unit tests (Node test runner), one per requirement with code behind it

## Approach

Methodology: test-after (org default for express): implement a layer, then write and run its tests.

```mermaid
flowchart LR
  S[aidlc-state.md per intent] --> P[progress.mjs]
  A[audit windows, credits, hours rows] --> D[dashboard.mjs data builder]
  P --> D
  D -->|JSON, escaped| H[HTML page]
  B[dashboard/dist app.js and app.css] --> H
  H --> F[file written by runDashboard]
```

- The command-line tool stays dependency-free. Only `aidlc-stage-credits/dashboard/` has `package.json` with React and Vite. Its build output `dashboard/dist/app.js` and `dashboard/dist/app.css` is committed and read at run time by `src/dashboard.mjs`.
- Pure logic (reading progress, building the data, sorting and filtering in the UI) lives in plain `.mjs`/`.js` files so the Node test runner tests it without a browser.
- `runReport` and `runDashboard` share one collection function so the figures are identical. `runReport` output stays byte for byte the same (the existing suite guards it).

## Assumptions

- The command is `aidlc-stage-credits dashboard <file.html>` with `--intent`, `--rates-file`, `--adjust-file`, `--no-llm-adjust`, `--force` (assumption `[assumption]` of the requirements).
- JavaScript with JSX (no TypeScript) for the React app, to keep the toolchain to React, React DOM, Vite and the React plugin.
- `.gitignore` (the person's file) gets one `node_modules/` line, because installing the dashboard's build tools creates that folder and it must not be committed. The work cannot be built cleanly without it.

## Steps

- [x] **Step 1: Project structure and configuration skeleton.** Create `aidlc-stage-credits/dashboard/` with `package.json` (react, react-dom; dev: vite, @vitejs/plugin-react), `vite.config.js` (IIFE library build, fixed names `app.js` and `app.css`, no code splitting), `index.html` for development. Add `node_modules/` to `.gitignore`. Add `dashboard/dist` to the `files` list and the dashboard test folder to the `test` script of `aidlc-stage-credits/package.json`. (FR7, NFR2)
- [x] **Step 2: Verify the existing test runner and record the unit-scoped command.** Runner is `node --test`; the command is recorded in `unit-test-instructions.md`. Run the existing suite once for the baseline. (NFR8)
- [x] **Step 3: Progress reader, implement.** `src/progress.mjs`: `parseStatePlan(text)` reads the stage list of `aidlc-state.md` (`- [<box>] <stage> — EXECUTE|SKIP`), drops the three bootstrap stages and SKIP stages, and returns the planned stages with their state (done for `[x]` and `[S]`, current for `[-]`, `[?]`, `[R]`, planned for `[ ]`), `done`, `total`, `percent`, the `current` stage and `complete`. `readIntentProgress(root, space, intent)` reads the file and returns `{available:false}` when it is missing or has no planned stage. (FR3, FR3.1, FR3.2, FR3.3)
- [x] **Step 4: Progress reader, tests.** `test/progress.test.mjs`: counts and percent (FR3.1), `[S]` counts as done and bootstrap and SKIP excluded (FR3.1), current stage and state words (FR3.2), complete intent, missing file gives `available:false` (FR3.3).
- [x] **Step 5: Data builder, implement.** `src/dashboard.mjs`: `buildDashboardData({totals, hours, audits, scopes, levels, progress, headline, summary, explanation, toolVersion})` returns the plain data object (per intent: scope, level, credits, manual, actual, saved, adjusted manual and saved, COCOMO, progress, stages with state and figures, windows; project totals; snapshot time from the newest audit time) (FR2, FR2.1, FR3, FR4, FR4.1, FR4.2, FR5, FR6). `embedJson(value)` escapes `<`, `>`, `&`, U+2028 and U+2029 (NFR6). `dashboardPage(data, bundle)` returns the full HTML with the data in a `<script type="application/json">`, the CSS in a `<style>` and the JS in a `<script>`, with any `</script` in the bundle neutralised (NFR1, NFR6, NFR7). `readBundle()` reads `dashboard/dist/app.js` and `app.css` and fails with a clear message naming the missing file and how to rebuild.
- [x] **Step 6: Data builder, tests.** `test/dashboard.test.mjs`: data fields and stage states, snapshot time is the newest audit time, project totals add up (FR2.1, FR6), a hostile intent name (`</script><img onerror=x>`, U+2028) cannot break out of the data block (NFR6), same input gives the same page bytes (NFR7), no `http://` or `https://` resource reference, no `eval(` in the page (NFR1).
- [x] **Step 7: Command, implement.** In `src/actions.mjs` move the shared collection part of `runReport` (project, intents, audits, rates, sessions, credits, hours, adjustments, explanation rows) into `collectReportRun`, use it in `runReport` and in the new `runDashboard({file, intents, ratesFile, adjustFile, noAdjust, force, ...})`, which writes through the existing `writeHtmlFile` (refuse overwrite without `--force`, temporary file and rename). In `src/cli.mjs` add the `dashboard` action with the same option parsing helpers and update `USAGE`. (FR1, FR1.1, FR1.2, FR1.3)
- [x] **Step 8: Command, tests.** `test/dashboard-command.test.mjs`: writes the page and exits 0 (FR1); report output is unchanged by the refactor (FR1, existing suite); refuses an existing file without `--force` and replaces it with it (FR1.1); `--intent` limits the intents and an unknown intent is refused like `report` (FR1.2, FR1.3); no project and no Kiro data give the `report` messages, exit 1 and no file (FR1.3).
- [x] **Step 9: React app, implement.** In `dashboard/src/`: `model.js` (pure: format numbers, sort, filter, progress label, stage state words), `App.jsx` (reads the embedded data, view state), `Header.jsx` (headline, snapshot time, project totals), `IntentCard.jsx` and `IntentList.jsx` (card per intent with scope, level, progress bar `role="progressbar"`, stage step dots, current stage, credits and hours; sort and filter controls), `IntentDetail.jsx` (stage table with state, credits, actual, manual, saved, adjusted, COCOMO; UTC timeline; `no rate` and limited multiplier marks), `Explanation.jsx` (the "How the hours are worked out" block), `styles.css` (design tokens, light and dark by `prefers-color-scheme`, responsive 360 to 1920 px, colour-blind safe palette, focus rings, reduced motion). `data-testid` on every interactive element. No external font, image or script. (FR2, FR2.2, FR3, FR4, FR5, NFR3, NFR4)
- [x] **Step 10: React app, tests.** `dashboard/test/model.test.mjs`: sort by name, credits, saved and progress and filter by name (FR2.2); progress label and state words (FR3.2); `progress not available` label (FR3.3); stage rows carry `no rate` and limited marks (FR4.2).
- [x] **Step 11: Build and commit the bundle.** Run `npm install` then `npm run build` in `aidlc-stage-credits/dashboard/`; keep `dist/app.js` and `dist/app.css`; check the bundle has no `eval`, no `http` resource reference and no `</script`. A test (`test/dashboard.test.mjs`) asserts the two files exist and are non-empty (FR7, NFR1, NFR2).
- [x] **Step 12: End-to-end run.** Run `aidlc-stage-credits dashboard` against this project; check the file size (NFR5), the data (all intents, progress for each), and that it holds no `http(s)://` resource. Record the timing and size in `code-summary.md`. Browser display is checked by the person (no browser is available to this build).
- [x] **Step 13: Documentation and traceability.** Update `README.md`, `aidlc-stage-credits/README.md`, `aidlc-stage-credits/SKILL.md` and `docs/estimation_user_manual.md` (the new command, the progress rules, how to rebuild the bundle), bump the package version to 1.12.0 (NFR9). Write `code-summary.md` and `traceability.json`.

## Requirement traceability

| Requirement | Steps |
|---|---|
| FR1, FR1.1, FR1.2, FR1.3 | 7, 8 |
| FR2, FR2.1 | 5, 6, 9 |
| FR2.2 | 9, 10 |
| FR3, FR3.1, FR3.2, FR3.3 | 3, 4, 5, 9, 10 |
| FR4, FR4.1, FR4.2 | 5, 9, 10 |
| FR5 | 5, 9 |
| FR6 | 5, 6 |
| FR7 | 1, 11 |
| NFR1 | 5, 6, 11, 12 |
| NFR2 | 1, 11 |
| NFR3, NFR4 | 9 (checked by the person in a browser, see Step 12) |
| NFR5 | 12 |
| NFR6 | 5, 6 |
| NFR7 | 5, 6 |
| NFR8 | 2, 4, 6, 8, 10 |
| NFR9 | 13 |

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:cff7d75ead70300a3346098ff62caa3129571437ff17d6c28091c2ae9e854e86",
  "contract_sha256": "sha256:8dc162b647d4a0393008077356256bc796702bc876b60dcef87cbd9e02362c9f"
}
```

# AI-DLC State Tracking

## Project Information
- **Project**: add a second, independently-computed manual-hours baseline for size-eligible stages, derived from COCOMO II effort estimation, alongside the existing flat rate-table figure and the content-adjusted multiplier figure, so the report can show two different estimation methods cross-checking each other rather than relying on a single hand-picked number. Current baseline (already shipped): manual hours per stage come from a flat lookup table in rates.mjs, keyed by (scope, stage, complexity level), with values proposed by the team and stored in a plain JSON rates file. A second figure, adj manual h, applies an LLM-judged multiplier to that same rate-table figure based on the stage's actual artifact. Both are estimates by the team, not derived from a standard estimation model. Why: COCOMO II is a widely used, decades-calibrated size-based effort model (Effort (PM) = A × Size^B × ΠEffortMultipliers). For stages where "lines of code" is a meaningful size metric — primarily code-generation, possibly build-and-test — a COCOMO-derived figure gives a standard, externally-grounded reference point distinct from the team's own hand-picked rate table. Showing both side by side is more defensible than either alone, and makes a "benchmarked against a standard estimation model" claim actually true. Scope: Applies only to stages where a size metric exists from the diff: the lines added/removed/modified already computed in changes.mjs (changedFilesInWindows) for the artifacts action. Stages with no code-sized artifact (requirements-analysis, domain-design, deployment-execution, the bootstrap stages, etc.) are not eligible and keep only the existing rate-table figure. New pure-logic module, cocomo.mjs, consistent with the existing style of rates.mjs/complexity.mjs (no file access, deterministic, unit-testable). Output: a third figure, cocomo h, shown alongside manual h and adj manual h for every eligible stage; ineligible stages show it blank/n/a, not 0. Approach: Compute KLOC per stage from the diff size already gathered (lines added + modified, consistent with how changes.mjs tracks writes). Apply the standard COCOMO II intermediate formula: A ≈ 2.94 as the default coefficient, B derived from the five scale factors (precedentedness, flexibility, risk resolution, team cohesion, process maturity — each defaulted to a nominal rating absent project-specific input), and the 17 effort multipliers defaulted to neutral (1.0). Convert person-months to hours via a configurable hours-per-person-month constant. Overrides from day one: the rates file gains an optional cocomo block — scale factors, individual effort multipliers, the A coefficient, and the hours-per-person-month constant can all be overridden per project, the same layered-override pattern the project already uses for stage hours and complexity limits (stage-credits-rates.json replacing built-ins; --rates-file replacing everything). Unset fields fall back to COCOMO's published nominal defaults. This is purely additive: nothing about the existing rate-table or multiplier-adjustment logic changes. Constraints (matching the project's existing ones): Zero new runtime dependencies — COCOMO's formula and override layering are plain arithmetic/JSON parsing, implementable in plain JS. No ground truth to calibrate the COCOMO constants or overrides against yet; log the figure the same way the adjustment figures are logged, for future comparison against actual hours. A malformed override (unknown key, out-of-range rating, non-numeric value) is refused the same way a malformed rates file is refused today — named file, scope/field, exit code 1. Must stay consistent with NFR5/NFR1 (hours only, no prompts/paths/content in any export). Out of scope (for now): applying COCOMO to non-code stages, reconciling disagreement between the three figures (manual h, adj manual h, cocomo h) into a single number — all three are shown, none is authoritative, auto-tuning the overrides from historical data (manual override only, for now).
- **Project Description Source**: project-description.json
- **Project Type**: Brownfield
- **Project Type Source**: workspace scan
- **Scope**: express
- **Start Date**: 2026-12-06T12:38:04Z
- **Question Id**: 46cab2e4
- **State Version**: 8
- **Active Agent**: aidlc-pipeline-deploy-agent
- **Worktree Path**:
- **Bolt Refs**:
- **Practices Affirmed Timestamp**:

## Scope Configuration
- **Stages to Execute**: 0.1 (workspace-scaffold), 0.2 (workspace-detection), 0.3 (state-init), 2.1 (reverse-engineering), 2.3 (requirements-analysis), 3.5 (code-generation), 3.6 (build-and-test), 4.1 (deployment-pipeline), 4.3 (deployment-execution), 4.4 (observability-setup)
- **Stages to Skip**: 1.1 (intent-capture), 1.2 (market-research), 1.3 (feasibility), 1.4 (scope-definition), 1.5 (team-formation), 1.6 (rough-mockups), 1.7 (approval-handoff), 2.2 (practices-discovery), 2.4 (user-stories), 2.5 (refined-mockups), 2.6 (domain-design), 2.7 (units-generation), 2.8 (contract-design), 2.9 (delivery-planning), 3.1 (functional-design), 3.2 (nfr-requirements), 3.3 (nfr-design), 3.4 (infrastructure-design), 3.7 (ci-pipeline), 4.2 (environment-provisioning), 4.5 (incident-response), 4.6 (performance-validation), 4.7 (feedback-optimization)
- **Depth**: Minimal
- **Test Strategy**: Minimal
- **Review Override**: 
- **Guard Policy**: off (from scope express)
- **Sensors**: off (from scope express)
- **Learnings**: off (from scope express)
- **Summary Confirmation**: off (from scope express)
- **Plan Approval**: off (from scope express)
- **Collaborators**: off (from scope express)

## Workspace State
- **Project Root**: .
- **Languages**: JavaScript
- **Frameworks**: Unknown
- **Build System**: npm (package.json)

## Execution Plan Summary
- **Total Stages**: 10
- **Completed**: 7
- **In Progress**: deployment-execution

## Runtime State
- **Revision Count**: 0

## Phase Progress
<!-- Status values: Pending, Active, Verified, Skipped -->

- **Initialization**: Verified
- **Ideation**: Skipped
- **Inception**: Verified
- **Construction**: Verified
- **Operation**: Active

## Stage Progress
<!-- Checkbox states: [ ] not started, [-] in progress, [?] awaiting approval (gate open), [R] revising (user rejected gate), [x] completed, [S] skipped via --stage/--phase jump -->

### INITIALIZATION PHASE
- [x] workspace-scaffold — EXECUTE
- [x] workspace-detection — EXECUTE
- [x] state-init — EXECUTE

### IDEATION PHASE
- [ ] intent-capture — SKIP
- [ ] market-research — SKIP
- [ ] feasibility — SKIP
- [ ] scope-definition — SKIP
- [ ] team-formation — SKIP
- [ ] rough-mockups — SKIP
- [ ] approval-handoff — SKIP

### INCEPTION PHASE
- [x] reverse-engineering — EXECUTE
- [ ] practices-discovery — SKIP
- [x] requirements-analysis — EXECUTE
- [ ] user-stories — SKIP
- [ ] refined-mockups — SKIP
- [ ] domain-design — SKIP
- [ ] units-generation — SKIP
- [ ] contract-design — SKIP
- [ ] delivery-planning — SKIP

### CONSTRUCTION PHASE
- [ ] functional-design — SKIP
- [ ] nfr-requirements — SKIP
- [ ] nfr-design — SKIP
- [ ] infrastructure-design — SKIP
- [x] code-generation — EXECUTE
- [x] build-and-test — EXECUTE
- [ ] ci-pipeline — SKIP

### OPERATION PHASE
- [S] deployment-pipeline — EXECUTE
- [ ] environment-provisioning — SKIP
- [-] deployment-execution — EXECUTE
- [ ] observability-setup — EXECUTE
- [ ] incident-response — SKIP
- [ ] performance-validation — SKIP
- [ ] feedback-optimization — SKIP

## Current Status
- **Lifecycle Phase**: OPERATION
- **Current Stage**: deployment-execution
- **Next Stage**: observability-setup
- **Status**: Running
- **Last Updated**: 2026-12-06T13:41:27Z

## Session Resume Point
- **Last Completed Stage**: build-and-test
- **Next Action**: Execute Deployment Execution
- **Pending Artifacts**: none

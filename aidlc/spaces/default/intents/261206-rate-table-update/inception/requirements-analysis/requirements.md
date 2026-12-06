# Requirements: update the built-in rate table

## Intent Analysis

The person gave new manual hours for two stages, `code-generation` and `deployment-execution`, in four scopes (`express`, `poc`, `refactor`, `default`), in the shape of a rates file. The values are 5.6 times the current built-in hours. A project rates file with the same values was already written (`aidlc/stage-credits-rates.json`). This intent puts the same values into the built-in table in `src/rates.mjs`, so that they are the default for everyone who uses the package, and releases it.

Type: change of constants in an existing package (brownfield), in `aidlc-stage-credits/`. Complexity: simple. No new code path.

## Functional Requirements

### FR1 The new built-in hours
- FR1.1 In the built-in table the hours of `code-generation` shall be 89.6 for `express`, 44.8 for `poc`, 89.6 for `refactor` and 134.4 for `default`.
- FR1.2 In the built-in table the hours of `deployment-execution` shall be 11.2 for `express`, 5.6 for `poc`, 11.2 for `refactor` and 22.4 for `default`.
- FR1.3 Every other value of the built-in table (the other 31 stages in each of the four scopes, and the four scope defaults 3, 1.5, 3 and 6) shall stay as it is.

### FR2 Levels follow
- FR2.1 The built-in `small` and `large` tables stay half and double of the scope's medium hours, so they follow the new values (for example `express` `code-generation` is 44.8 at `small` and 179.2 at `large`). No separate small or large values are written.
- FR2.2 The rules for a project rates file, `--rates-file`, the fallback chain and the complexity limits do not change.

### FR3 Tests and documentation
- FR3.1 Every automated test that depends on a changed built-in value shall be updated to the new value; none is weakened or removed. The test that pins `express` `code-generation` at 16 is changed to 89.6, and a new test pins all eight new values and checks that the other stages and the scope defaults are unchanged.
- FR3.2 Where `README.md`, `SKILL.md` or the root `README.md` state a built-in hour that changed, it shall be corrected.
- FR3.3 The package version shall be raised for the changed defaults.

## Non-Functional Requirements

- NFR1 Compatibility: file formats are unchanged. Exports of every version are still read. The report, export and combine commands behave as before except that the manual-hours figures that use the built-in table are different.
- NFR2 Determinism: the same input still gives byte-identical output.
- NFR3 Verifiability: FR1 to FR3 each have a test or a checked file that fails when the requirement is broken, and the existing tests stay green except where FR3.1 updates a pinned value.
- NFR4 Zero runtime dependencies and Node 22 or later, as today.

## Constraints

- The figures are estimates by the team. The new values come from the person and are not derived by the tool.
- Only hours change; no name, path or credit is added anywhere (NFR5 of earlier work).

## Assumptions

- A1 [desc] The eight values are for the `medium` level (a scope's own `stages`), as in a rates file; `small` and `large` follow by half and double (FR2.1). If the person wants other `small` and `large` values, they say so.
- A2 [desc] The version goes to 1.7.1 (a patch: only constants change). The person confirms or asks for 1.8.0.
- A3 The project rates file `aidlc/stage-credits-rates.json` replaces the built-in table in this project, so the new built-ins change nothing here until that file is removed. They matter for everyone else and for `combine`, which recomputes manual hours from the rates in effect.
- A4 Once released, `report` and `combine` give different manual hours for every intent and export that uses `express`, `poc`, `refactor` or `default` stages `code-generation` or `deployment-execution` and no rates file: past figures shift. Exports already written are not changed (v1 to v5 files hold no manual hours except through `combine`'s recomputation).
- A5 The scope names of the other AI-DLC scopes (for example `bugfix`) are not in the table; they use the `default` column, as today.

## Out of Scope

- Changing any other hours, the scope defaults, the complexity limits or the half and double rule.
- Changing the project rates file, which was written separately and is not part of the release.
- Changing the COCOMO figure or its settings.

## Open Questions

- None blocking. A1 and A2 need the person's confirmation at approval.

## Sources

- [desc] Initial description: can you update the rate table, with the eight values for `code-generation` and `deployment-execution` in `express`, `poc`, `refactor` and `default`, and the note that the built-in table in `rates.mjs` is meant, as a new release.
- [assumption] A1 to A5 above.

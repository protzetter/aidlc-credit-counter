# Alarms

There are no CloudWatch alarms and no SNS topics, because there is no AWS account in this project.

- **Release pipeline:** the signal is GitHub's own email about a failed run.
- **The calibration:** the signal is the `calibrate` preview, read by the person.

## Release pipeline (unchanged)

| Alarm | Condition | Severity | Routed to | Response |
|-------|-----------|----------|-----------|----------|
| Test failure on main | `test` workflow ends `failure` on `main` | Medium | the person who pushed, by GitHub's failed-workflow email | fix forward or `git revert` the commit; no release until green |
| Release failure | `release` workflow ends `failure` on a `v*` tag | High | the person who pushed the tag, same email | read the failing step; delete the tag (`git push --delete origin <tag>`, `git tag -d <tag>`), fix, tag again |
| Release published with the wrong content | smoke test passes but the tool misbehaves | High | found by the person who installs it | `gh release delete <tag> --cleanup-tag`, then reinstall the previous tarball (see the rollback in `deployment-log.md`) |

Escalation: one maintainer owns the repository, so there is no on-call rotation.

## Keeping the calibration sound (new in 1.11.0)

**When to rerun `calibrate`** (preview first, `--yes` only when the numbers look right):
- after every few finished intents;
- after changing the hours table or the complexity limits, because the fit uses `manual h`;
- after switching `cocomo.lines` between `gross` and `net`.

| What you see in the preview | Meaning | What to do |
|---|---|---|
| A scope marked "rests on one/two intents" | the factor is unreliable | do not trust it yet: remove that scope from `cocomo.factors`, or set a value by hand |
| A factor above 1 | COCOMO is below the manual hours for that scope, typically scopes with very few lines (bugfix 6.58 on 162 lines) | check whether the manual hours for that scope are high, or set the factor by hand |
| A factor that moved by more than about 20% since the last run | the intents changed (new ones, or one still in progress) | look at the intents listed; rerun once the open intent has finished |
| Lines per hour above about 50 or below about 1 | an outlier intent (mostly docs, or almost no code) is pulling the fit | consider `"lines": "net"`, or treat the factor with care |
| `report` shows `cocomo h` far from `manual h` for one scope after `--yes` | the scope's intents changed since the calibration | rerun `calibrate --yes` |

**Remember:** `calibrate --yes` replaces the computed scopes' factors in the rates file in effect. Scopes it did not compute keep their hand-set values. To undo it, restore the file from git (`git checkout HEAD -- aidlc/stage-credits-rates.json`) or delete `cocomo.factors`.

---
work_item: 20261208-1342-hearts
created: 2026-12-08T13:44:08+07:00
base: d2b6e32ab8b033f10d5f94d00e756329f30ffc10
verdict: pass
---

# Review: Give songs one to five hearts

## Checked

- Depth: deep, because ratings are user data. The caller ruled out sub-agents, so one reviewer made both passes.
- Spec: acceptance items and D1 to D5, with the rating paths, row indexes, read-only instance and click handling.
- Standards: AGENTS.md checks and task ownership, plus the smell baseline.

## Proof

| Acceptance | Proof | How |
|---|---|---|
| Checks pass, with tests for hearts | ran | `cargo fmt --check`, clippy and `cargo test` passed after the F1 fix (54 and 6 tests) |
| The table and the player bar show hearts | read | Read `ui/app.slint`; the task records a screenshot, and the app was not launched in this review |
| A person clicks hearts and sees them stay after a restart | person | Click hearts in the table and the player bar, restart, and compare |

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| F1 | Spec (D3): rating the playing song with the library open saved it but did not list it until the view was redrawn (`src/main.rs`, `rate`). The fix has no automated test, since it needs a window | minor | fixed in commit 128af91 |
| F2 | Standards (AGENTS.md): `scripts/measure.ps1` changed, but the task owns only `src`, `ui` and `examples` | minor | proposal: add `scripts` to the task's `owns`; beyond the spec because no task owns the path |

## Accepted debt

none

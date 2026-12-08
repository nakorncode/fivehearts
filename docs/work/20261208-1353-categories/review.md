---
work_item: 20261208-1353-categories
created: 2026-12-08T13:49:40+07:00
base: ada78cbcd2766ce84999a2f6806aa60a565400cf
verdict: pass
---

# Review: Heart categories

## Checked

- Depth: light; one task changes code. It adds rules over stored data but no migration or format change.
- Spec: both acceptance items and D1 to D4, including read-only and failed-save state.
- Standards: AGENTS.md checks and the smell baseline.

## Proof

| Acceptance | Proof | How |
|---|---|---|
| Checks pass, with category tests | ran | Format, clippy and `cargo test` passed after the F1 fix |
| The window creates, switches and rates without changing `overall` | ran | Posted window clicks by the lead, recorded in task 01; the app was not launched in this review |

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| F1 | Spec (D1, D3): a hand-edited file listing `overall` or one name twice showed duplicate entries in the chooser and enabled "Remove category" for `overall` (src/store.rs, `from_json`) | minor | fixed in commit a4a3329 |

## Accepted debt

- A hand-edited file can still hold names that differ only in case, or break the trim and length rules. They are kept as written, because each may hold its own ratings.

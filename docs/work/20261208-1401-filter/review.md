---
work_item: 20261208-1401-filter
created: 2026-12-08T13:54:06+07:00
base: 788250837c1c3d37ae375d98de94d2149b61ea4c
verdict: pass
---

# Review: Filter the library by hearts and play the result

## Checked

- Depth: light; one task changes code, and the diff changes no stored data, auth, migrations or payments.
- Spec: both acceptance items and D1 to D4.
- Standards: AGENTS.md, GLOSSARY.md and the smell baseline.

## Proof

| Acceptance | Proof | How |
|---|---|---|
| Checks pass, with tests for each kind of filter | ran | `cargo fmt --check`, clippy with `-D warnings` and `cargo test` exited 0 after the fix; `src/table.rs` tests cover all, at least N and not rated |
| The window filters by category and level and Play all plays the shown songs | read | Read `src/main.rs` and `ui/app.slint`; the lead reported verifying both by posted clicks, and the app was not launched in this review |

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| F1 | Spec (D1): in `rate` in `src/main.rs`, rating a song that was not on screen appended it to the filtered library even when it failed the filter, so Play all played it too | blocking | fixed in commit 1f7e3f4 (no automated test, as `rate` needs a window) |

## Accepted debt

none

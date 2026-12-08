---
work_item: 20261208-1307-library
created: 2026-12-08T13:21:00+07:00
base: 1de9f032459670e58cfff9b0dd68deddd489291c
verdict: pass
---

# Review: Keep songs in a local library

## Checked

- Depth: deep, because the diff touches data handling. One reviewer made both passes; the caller ruled out sub-agents.
- Spec: acceptance items and D1 to D6.
- Standards: AGENTS.md checks, GLOSSARY.md and the smell baseline.

## Proof

| Acceptance | Proof | How |
|---|---|---|
| Checks pass, with the named tests | ran | `cargo fmt --check`, clippy with `-D warnings` and `cargo test` passed on the last fix (37 library tests, 5 app tests) |
| Search results can be added, and the library survives a restart | read | Add buttons read, not clicked. A test reopens a saved library. The debug build started on the library view with a data folder under `target/` |
| A public playlist link imports its tracks | ran | The lead ran `cargo run --example import` before the fixes: 99 and 158 tracks. Not rerun after F5 |
| A track can be removed | read | Remove handler read; `Library::remove` is tested |

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| F1 | Spec (D2, D3): `save` copied whatever was on disk over `.bak` and replaced it, so a file damaged or upgraded during a run destroyed the good backup and was overwritten. The backup was also not written atomically (`src/store.rs`) | blocking | fixed in commit 1f67f20 |
| F2 | Spec (D2): with `library.json` missing and `.bak` present the app started empty, and the second save replaced the backup (`src/store.rs`) | blocking | fixed in commit 4e804ea |
| F3 | Spec (D2): a save that changed nothing, such as adding a saved track, replaced the older backup with a copy of the current file (`src/store.rs`) | minor | fixed in commit 794081a |
| F4 | Spec (D2): two instances each saved their whole copy, silently dropping the other's changes (`src/main.rs`) | blocking | fixed in commit 437b133 |
| F5 | Spec (D6): `extend_limit` stops after the page that reaches the limit, so an import could exceed 5,000 tracks (`src/catalog.rs`) | minor | fixed in commit f8e2835 |
| F6 | Spec: switching views lost "Importing..." or an import error, and a late search or import result cleared the selection in the other view (`src/main.rs`) | minor | fixed in commit 378129f |
| F7 | The build warns of a binding loop on `share` in `Cells` that Slint says may panic at runtime (`ui/app.slint:19`). The line predates this diff | minor | proposal: beyond the spec |
| F8 | Standards: `playlist_id` rejects public ids with other prefixes, such as `UU` channel uploads, and matches `list=` inside a longer parameter name (`src/catalog.rs`) | minor | open |

## Accepted debt

none

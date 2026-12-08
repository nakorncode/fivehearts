---
work_item: 20261208-1409-sort
created: 2026-12-08T14:02:43+07:00
base: 83cc2766021e8cbc517400fd40795c5bd7e5f1b0
verdict: pass
---

# Review: Sort the table

## Checked

- Depth: deep, because the diff changes how the saved library order (user data) is written. Done as one pass by one reviewer, as the caller ruled out sub-agents.
- Spec: the three acceptance items and D1 to D6.
- Standards: AGENTS.md checks and the smell baseline; no GLOSSARY.md.

## Proof

| Acceptance | Proof | How |
|---|---|---|
| Checks pass, with tests for each sort, the header cycle, Thai order and moving | ran | cargo fmt --check, clippy with warnings denied and cargo test passed after the fixes; tests read in table.rs, store.rs and main.rs |
| Header clicks sort and Move up and Move down change the saved order | ran | Task 01 records posted clicks that sort and move; the move handler changed in this review and was checked by a unit test of the model and by reading, not by new clicks |
| README says what the app can do now | read | Claims compared with the code; one wrong path fixed |

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| F1 | Spec: moving a row that no longer passed the level filter (hearts cleared, row still shown) replaced the model's shown list without redrawing, so later Remove, rate or play acted on another song (src/main.rs) | blocking | fixed in commit 487af5e |
| F2 | Spec (D5): after a rating appended a row out of its saved place, Move up or Move down next to it could move the saved order the opposite way and reorder more than the one step shown (src/main.rs) | blocking | fixed in commit 487af5e; such a click now only redraws the saved order |
| F3 | Spec: README gave the alternative mpv location as mpvmpv.exe instead of mpv\mpv.exe | minor | fixed in commit a2b55bf |

## Accepted debt

none

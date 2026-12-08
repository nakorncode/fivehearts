---
work_item: 20261208-1325-shuffle-repeat
created: 2026-12-08T13:30:49+07:00
base: 3ff69917f989db66b555da4528951906dbcdc418
verdict: pass
---

# Review: Shuffle and repeat

## Checked

- Depth: light; one task changes code, and no auth, data handling, migrations or payments.
- Spec: the four acceptance items and D1 to D6.
- Standards: AGENTS.md checks and the smell baseline and GLOSSARY.md where present.

## Proof

| Acceptance | Proof | How |
|---|---|---|
| Checks pass, with queue tests | ran | `cargo fmt --check`, clippy with `-D warnings` and `cargo test` (43 + 5 passed) after both fixes; tests for each named case are present |
| Shuffle and repeat buttons show their setting | read | `ui/app.slint` and `apply_state` in `src/main.rs`; the window was not launched in this review |
| Smoke run passes | ran | `cargo run --release --example smoke` after the fixes: next, a repeat-one loop and a shuffled next |
| No layout warning | ran | Clippy build after touching `ui/app.slint` and `build.rs` printed no warning |

## Findings

| # | Finding | Severity | Resolution |
|---|---|---|---|
| F1 | Spec (D1, D4): a change of shuffle or repeat after `PlayNext`, before mpv reported the move, sent `playlist-remove 1` against the song now playing. A shuffle in that window, or after the end of a song, put the outgoing song first in the new order. `src/playback/core.rs` | minor | fixed in commit 545342f |
| F2 | Standards: the doc comment of `format_time` sat on `next_repeat`. `src/main.rs` | minor | fixed in commit 459623a |

## Accepted debt

- A change made after mpv has moved on by itself, while its end-of-file message is still unread, can still drop the song just started. The window is the delivery time of one pipe message.

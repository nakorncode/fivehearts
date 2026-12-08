---
id: 20261208-1543-userscript-queue-playback
status: open
created: 2026-12-08T15:43:00+07:00
kind: feature
---

# Play the sorted or filtered list through YouTube Music's own queue

## Problem

R21 sorts and filters the song rows of a playlist or search page, but playing still follows YouTube's own order. The owner wants the sorted or filtered list to play in that order, through YouTube Music's own queue, so that the queue shows the same songs and order.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Route to try first: the player's own `loadPlaylist` with the song ids of the visible rows | It is the player's own queue call, with no clicks per song | assistant |
| D2 | Route to try second: the row Action menu, "Add to queue" for each row in the sorted order | It uses YouTube Music's own menu, but it adds to the end of the queue | assistant |

Withdrawn: clearing the queue without asking (see `undecided:` below); the Like and Dislike buttons, which are account actions.

undecided: whether to clear the current queue before the sorted list is added (the list then plays from the top, but the current queue is lost and cannot be restored by reverting commits), or to append the sorted list to the end of the current queue (no loss, but the current queue plays first).

## Acceptance

- [ ] Playing the list starts its first song, and the queue shows the songs in the sorted order
- [ ] `node --test userscript/test/fivehearts.test.js` still passes
- [ ] `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` still pass

## Out of scope

- Sorting or filtering the queue itself
- Any change to the Like or Dislike buttons or to the account

## Technical shape

The page script would read the song ids of the sorted rows, then either call the player's playlist method or click each row's Action menu and its "Add to queue" item. Which one is kept depends on the decision in `undecided:` above.

## Risks and unverified facts

- Survey and probe on 2026-12-08 in one browser tab (the owner's signed-in account, playlist "Top 100 Songs Global"): `movie_player.loadPlaylist(ids, 0)` stored the three ids (playlist length 3) but the playing song did not change and the player stayed cued (state 5). `playVideoAt(1)` after it did not switch the song either. The on-screen queue still showed its earlier 51 items. The route does not work as tried.
- The row Action menu lists "Start mix", "Play next", "Add to queue", "Download", "Save to playlist", "Go to artist", "Share" and "Pin to Listen again". "Add to queue" was seen, not clicked.
- During the probe, a selector matched the row's Like button and clicked it once on the owner's account. A second click reverted it; the button then reads `aria-pressed="false"`, the state before the mistake. The owner has not been asked about this yet.

## Provenance

- docs/work/20261208-1534-userscript-sort-filter (R21: the sorted rows)
- docs/ROADMAP.md (R22)

---
id: 20261208-1543-userscript-queue-playback
status: open
created: 2026-12-08T15:43:00+07:00
kind: feature
---

# Play the sorted or filtered list through YouTube Music's own queue

## Problem

R21 sorts and filters the song rows of a playlist or search page, but playing still follows YouTube's own order. The owner wants the sorted or filtered list to reach YouTube Music's own queue in that order, so the queue shows the same songs in the same order.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Route: the row Action menu, the item "Add to queue", for each shown row in the order the rows are on the page | The player's own `loadPlaylist` did not switch songs when tried twice; the menu is the one route that works | assistant |
| D2 | The list is appended to the end of the current queue. The queue is never cleared | Clearing loses songs that reverting commits cannot restore; appending loses nothing and can be undone by removing the added songs | proposed: the owner has not chosen between clear and append; append is the only option that loses nothing |
| D3 | Only rows that are shown are added. Hidden rows are skipped | The owner sorted and filtered the list to choose what plays | assistant |
| D4 | The script clicks only the row's "Action menu" button and then the menu item named "Add to queue". It never clicks Like or Dislike | Like and Dislike change the owner's account | assistant |
| D5 | The control is a "Queue shown" button in the R20 bottom panel. It shows the count added, and the count that failed | Keeps the control with the other controls; a failed row is visible | assistant |

Withdrawn: the player's `loadPlaylist` route (tried twice, it did not switch songs); clearing the queue.

## Acceptance

- [ ] On a playlist page, "Queue shown" adds each shown row to the end of the queue in the shown order; the last queue items match the shown song ids in order (browser run, read from the queue)
- [ ] Hidden rows are not added, and Like and Dislike are not clicked (browser run)
- [ ] `node --test userscript/test/fivehearts.test.js` still passes
- [ ] `node --test extension/test/extension.test.js` passes after `node extension/build.js` rebuilds the copy
- [ ] `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` still pass (the Rust code is unchanged)

## Out of scope

- Clearing the queue, or starting playback of the list
- Sorting or filtering the queue itself
- Labels in other UI languages (see the risks)

## Technical shape

`userscript/fivehearts.user.js` gets one button in the bottom panel and one sequential loop. For each shown row, the loop clicks the row's "Action menu" button, waits up to two seconds for an open menu, clicks the item whose text is "Add to queue", and waits 400 ms before the next row. Any row that fails is counted and skipped. The copy `extension/fivehearts.js` is rebuilt with `node extension/build.js`.

## Risks and unverified facts

- The menu label "Add to queue" is in English. A YouTube Music page in another language will not match it; the count of failed rows shows this.
- Appending puts the list after songs already in the queue, so the list does not play first. The owner clears the queue by hand if that is wanted.
- The browser check adds a few songs to the owner's current queue. No account data changes.
- A long playlist takes about 0.5 s per row plus the menu wait. Not measured for 92 rows.
- Probe on 2026-12-08: the row menu lists "Start mix", "Play next", "Add to queue", "Download", "Save to playlist", "Go to artist", "Share" and "Pin to Listen again". `loadPlaylist` stored three ids but did not switch songs.

## Provenance

- docs/work/20261208-1534-userscript-sort-filter (R21: the sorted rows)
- docs/work/20261208-1543-userscript-queue-playback/tasks (the earlier blocked task, reopened)
- docs/ROADMAP.md (R22, and its set-aside note)

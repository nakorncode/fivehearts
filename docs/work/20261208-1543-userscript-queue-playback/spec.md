---
id: 20261208-1543-userscript-queue-playback
status: open
created: 2026-12-08T15:43:00+07:00
kind: feature
---

# Play the sorted or filtered list next, in its order

## Problem

R21 sorts and filters the song rows of a playlist or search page, but playing still follows YouTube's own order. The owner wants the sorted or filtered list to play in that order through YouTube Music's own queue.

The first attempt added each row to the end of the queue. The browser check found that, when nothing plays, the first "Add to queue" starts playback and rebuilds the queue from that song, so the list did not follow in order. A check on 2026-12-08 found the route below, which keeps the order without clearing the queue.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Route: the row's Action menu, then the item "Play next". The shown rows are added in reverse page order, so that the first shown row plays first, right after the song that plays | Checked on 2026-12-08 with a song playing: "Play next" for row 3, then row 2, gave the queue row 2, row 3, then the old queue. "Add to queue" appends to the end, which is what failed | assistant |
| D2 | The queue is never cleared. The shown list goes right after the current song and before the rest of the queue, which stays in place | Nothing the owner has is lost. This also answers the earlier question of clear or append, which no longer needs a choice | assistant |
| D3 | Only rows that are shown are added. Hidden rows are skipped | The owner sorted and filtered the list to choose what plays | assistant |
| D4 | The script clicks only the row's "Action menu" button and then the menu item "Play next" (or "Add to queue" in D6). It never clicks Like or Dislike. The song that plays is skipped | Like and Dislike change the owner's account. The song that plays is already playing | assistant |
| D5 | The control is a "Queue shown" button in the More group of the bottom panel (R25 D5). It shows the count added and the count that failed | It is a secondary control, like sort and filter. A failed row is visible | assistant |
| D6 | When nothing plays, the first shown row starts with "Add to queue", and the rest follow with "Play next" in reverse order. The first row's song then plays first, so the owner's choice "start the first shown song first" is taken | The earlier open question: start the first shown song, or accept the rebuilt queue. This takes the first option, so no shown song is lost | proposed: the owner has not chosen between the two options; this one keeps the order, and the other rebuilds the queue |

Withdrawn: the player's `loadPlaylist` route (tried twice, it did not switch songs); clearing the queue; appending to the end of the queue (its order could not be kept).

## Acceptance

- [ ] With a song playing, "Queue shown" places the shown rows right after the current song, in the shown order and before the rest of the queue (browser: the queue items after the current one equal the shown song ids in order)
- [ ] With nothing playing, the first shown row starts and the others follow in order (browser)
- [ ] Hidden rows and the song that plays are not added; Like and Dislike are never clicked (browser: the labels clicked are logged)
- [ ] The button label shows the count added and the count failed when the run ends
- [ ] `node --test userscript/test/fivehearts.test.js` passes (36 tests)
- [ ] `node --check userscript/fivehearts.user.js` passes
- [ ] `node extension/build.js` runs after the last edit, and `node --test extension/test/extension.test.js` passes (4 tests)
- [ ] `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` pass (the Rust code is unchanged)

## Out of scope

- Clearing the queue
- Sorting or filtering the queue itself
- Labels in other UI languages (see the risks)

## Technical shape

`userscript/fivehearts.user.js` gets one button in the More group and one sequential loop. The loop reads the shown rows in page order, drops the song that plays, and then runs the menu clicks in reverse: for each row, it clicks the row's "Action menu" button, waits up to two seconds for an open menu, clicks the item named "Play next", and waits 400 ms. When nothing plays (D6), the first row is clicked with "Add to queue" first. Any row whose menu or item is not found is counted as failed and skipped. The copy `extension/fivehearts.js` is rebuilt with `node extension/build.js`.

## Risks and unverified facts

- The labels "Play next" and "Add to queue" are in English. A page in another language will not match them; the failed count shows this.
- The three-step order (D1) was checked with a song playing. The full list of several rows, and the idle start followed by the rest (D6), were not checked end to end.
- When nothing plays but a queue exists, the first "Add to queue" may replace that queue. Not checked whether an idle queue exists in practice.
- A long playlist takes about 0.5 s per row plus the menu wait. Not measured for 92 rows.
- The browser check plays songs on the owner's account and changes the queue. The check starts from an empty queue and ends with the queue cleared and playback stopped.
- The work-in-progress commit `ace933e` (the append route) is not on this branch. It was dropped during the rebase onto master because the route changed; it stays reachable by its hash until garbage collection.

## Provenance

- docs/work/20261208-1534-userscript-sort-filter (R21: the sorted rows)
- docs/work/20261208-1610-userscript-debts (R25: the More group, D5)
- docs/ROADMAP.md (R22, and its set-aside note)

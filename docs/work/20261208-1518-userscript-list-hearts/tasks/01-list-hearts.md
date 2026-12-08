---
id: 01
status: done
blocked_by: []
owns: [userscript/fivehearts.user.js, userscript/test/fivehearts.test.js]
---

# Userscript: hearts on each playlist, search and queue row

## Goal

`userscript/fivehearts.user.js` shows the five-heart control on each playlist or search row that has a song id, and on
each queue item that has one, and a click in any of them sets the hearts for that song everywhere on the page.

## Acceptance

- [x] `node --test userscript/test/fivehearts.test.js` passes, with new tests for `songIdFromHrefs` and `queueSongId`
- [x] `node --check userscript/fivehearts.user.js` passes
- [x] Each control is added once per element; an element with no song id has no control

## Notes

- Row selector: `ytmusic-responsive-list-item-renderer`. Song id: first `a[href*="watch"]` link in the row whose href has a `v` parameter (`songIdFromHrefs` gets the hrefs as strings).
- Queue selector: `ytmusic-player-queue-item`. Song id: `element.data.videoId` when it is a non-empty string (`queueSongId` gets the data object).
- Keep the R18 bar control and its id `fivehearts-hearts` unchanged. Row controls use the class `fivehearts-row`, not an id, because there are many.
- Each control reads its song id from its own element at every draw and click (rows are reused by YouTube).
- A click on a row or queue control calls `stopPropagation` so the row does not start playing.
- After a click, redraw every row control and the bar control, so they show the same song's hearts.
- Export `songIdFromHrefs` and `queueSongId` with the other pure functions in `module.exports`.
- Keep the storage rules of R18: `load`, `save`, refusal of unreadable values, and the clear rule.
- Use no libraries. Run `node --test userscript/test/fivehearts.test.js` once at the end, with its output in `target/r19-test.log`, and read the totals from that file.
- Live facts (2026-12-08): playlist first row has one watch link with a `v`; search had 10 of 31 rows with such a link; the queue's 50 items each had a `data.videoId`.
- Deviation, made by the implementer: the spec said `refreshAll` resets `state.drawnId`. That loops through the observer, so the reset moved into `rate()`, which runs on click.
- Ran: `node --test` 15 of 15 pass (`target/r19-test.log`). `node --check` passes.
- Ran in Chrome, script pasted by hand on each page load: playlist, 99 rows, 92 with an id, each with one control; a rating stored earlier showed 4 hearts after a page load; a click on a row set 2 in that row and in storage, and the click did not reach the row. Search, 31 rows, 10 with an id; a song that appears twice updated both rows on one click. Queue, 51 items, each with an id and a control; a click on the playing item set its hearts, the player bar and storage together; the playing song did not change, and the click did not reach the item. Screenshot of the playlist: controls sit after the duration with no overlap.
- Not checked: album, artist and home pages (D8); a real userscript manager.

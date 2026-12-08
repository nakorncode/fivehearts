---
id: 01
status: open
blocked_by: []
owns: [userscript/fivehearts.user.js, userscript/test/fivehearts.test.js]
---

# Userscript: hearts on each playlist, search and queue row

## Goal

`userscript/fivehearts.user.js` shows the five-heart control on each playlist or search row that has a song id, and on
each queue item that has one, and a click in any of them sets the hearts for that song everywhere on the page.

## Acceptance

- [ ] `node --test userscript/test/fivehearts.test.js` passes, with new tests for `songIdFromHrefs` and `queueSongId`
- [ ] `node --check userscript/fivehearts.user.js` passes
- [ ] Each control is added once per element; an element with no song id has no control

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

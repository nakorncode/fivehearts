---
id: 20261208-1518-userscript-list-hearts
status: open
created: 2026-12-08T15:18:00+07:00
kind: feature
---

# Show 1-5 hearts on each song in YouTube Music's lists

## Problem

The hearts of R18 show only for the song that is playing. The owner rates songs while browsing playlists,
the queue and search results, so the hearts must show on each song row in those lists and stay in step with
the player bar.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | A playlist or search row (`ytmusic-responsive-list-item-renderer`) takes its song id from the `v` parameter of its first link whose href contains `watch` and has a `v` | Live check 2026-12-08: the first row of the Top 100 playlist has such a link; on search for a generic term, 10 of 31 rows had one, with 9 distinct ids | live check, see the task notes |
| D2 | A queue item (`ytmusic-player-queue-item`) takes its song id from the element's `data.videoId` | Live check 2026-12-08: the queue had no watch link and no id attribute; 50 of 50 items had a string `data.videoId`, all distinct, and the first matched the playing song. Thumbnail URLs carried the id for only 11 of 50 items, so they are not used | live check, see the task notes |
| D3 | A row or queue item with no song id gets no control, and a control already there is removed when its element no longer has a song id | YouTube reuses these elements for other content, such as albums | assistant |
| D4 | Every control reads the song id from its own element each time it is drawn or clicked | YouTube reuses rows as the list scrolls, so a stored id could go stale | assistant |
| D5 | A click in any row or queue control sets the hearts for that song, then redraws every row control and the player bar control | The same song must show the same hearts everywhere on the page | assistant |
| D6 | A control stops click propagation, so the row or queue item does not start playing | Clicking a row plays it, and rating must not change the song | assistant |
| D7 | Only the `overall` category is shown and set | Categories are R20 and sorting is R21 | docs/ROADMAP.md |
| D8 | Other pages that use the same row element, such as album, artist and home, get the control where the row has a song id | The same element is used there; they are not checked, so the report names them as unverified | assistant |

Withdrawn: reading the hearts from YouTube's own data, because the page does not expose them; giving queue items
their id from the thumbnail URL, because only 11 of 50 queue items carried it.

## Acceptance

- [ ] `node --test userscript/test/fivehearts.test.js` passes, covering the song id from a watch link with and without a `list` parameter, a link with no `v` (null), the first link with a `v` in a list of hrefs, and a queue `data.videoId` that is missing or empty (null)
- [ ] `node --check userscript/fivehearts.user.js` passes
- [ ] On the playlist page, every row with a song id shows five hearts; a click sets the hearts in that row, in the other rows of the same song, and in the player bar (checked in the browser by reading the control states)
- [ ] On the search page, rows with a song id show hearts; a click on a row's hearts does not change the playing song
- [ ] In the queue, items show hearts; a click on them sets the hearts and does not change the playing song
- [ ] After a page reload, the hearts set in the browser show again on the same rows
- [ ] `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` still pass (the Rust code is unchanged)

## Out of scope

- Categories, sorting, filtering, playing a sorted list, packaging and export
- Checking album, artist and home pages (see D8)

## Technical shape

The single file `userscript/fivehearts.user.js` gets two pure functions for tests: one takes a list of hrefs and
returns the first song id found, the other takes a queue item's data and returns its song id. The page code finds
rows by the two element names, adds one control to each element that has a song id, and keeps the R18 bar control.
Storage, the clear rule and the refusal of unreadable values are unchanged.

## Risks and unverified facts

- Queue song ids come from `data.videoId`, a property YouTube's component holds and not a documented API. If it is
  missing, queue items get no control and the report names this. The other lists still work.
- A control placed inside a row may move the row's layout. A screenshot check on the playlist and the queue settles it.
- D8: album, artist and home pages are not checked.

## Provenance

- docs/work/20261208-1512-userscript-current-hearts (R18: the bar control, storage and rules)
- docs/ROADMAP.md (R19)

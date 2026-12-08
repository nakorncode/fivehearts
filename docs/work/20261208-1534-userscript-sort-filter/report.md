---
work_item: 20261208-1534-userscript-sort-filter
created: 2026-12-08T15:39:00+07:00
---

# Report: Sort and filter the song rows on the page

## Result

On playlist and search pages the owner can sort the song rows by hearts in the chosen category (high first or low
first), by title, by artist, or back to the playlist order. The same selects can filter the rows to not rated,
rated, 3 hearts or more, or 5 hearts only. The two selects sit in the bottom panel next to the hearts. Not done:
sorting or filtering the queue (R22 plays the sorted list), reordering rows by hand (see D3 in `questions.md`), and
keeping the choices after a reload.

## Try it

1. Open a playlist on music.youtube.com and start a song, so the bottom panel appears.
2. In the panel, choose "Hearts, high first" in the sort select. Songs with hearts move to the top, highest first.
3. Choose "Not rated" in the filter select. Only the songs with no hearts in the chosen category stay visible.
4. Choose "Playlist order" in the sort select and "All songs" in the filter select. The original order and every row come back.

## Checked

- `node --test userscript/test/fivehearts.test.js` covers `orderSongs` (each key, ties, unrated as 0, case, no
  mutation) and `matchesFilter` (each key): ran, 28 of 28 pass (`target/r21-test-lead.log`).
- `node --check userscript/fivehearts.user.js` passes: ran.
- In a browser tab on the playlist page, with the script pasted by hand: sort by title puts the titles in order, and
  still does 3 seconds later; sort by artist puts the artists in order; after a click that rates one row 4 hearts,
  "Hearts, high first" puts that row first and storage holds 4; "Not rated" shows 91 of 92 song rows; "Rated"
  shows only that row; "Playlist order" restores the original sequence of song ids; the playing song did not change: ran.
- `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` still pass: ran by a tester,
  73 tests passed, 0 failed (`target/r21-cargo-test.log`).
- Review of the change against the spec: pass, by the reviewer (`review.md` of this work item, removed at close,
  kept in git history).

## Unsure choices

- Custom order is the playlist order (decision D3, a proposal, see `questions.md`). Cost: the owner cannot reorder
  rows by hand.
- A row that YouTube re-renders as a new element gets a new position at the end, so "Playlist order" would not put
  that row back where it was (reviewer finding F1). Not seen in the browser; a long scroll was not checked. Cost: a
  row can sit out of order after YouTube re-renders it.
- YouTube's own index numbers do not follow the new order (decision D7).
- A rating click re-sorts the list when the sort depends on hearts (decision D8), so a row can move under the cursor.
- The bottom panel is wider now and can cover the lowest visible row of a playlist (seen in a screenshot, not changed).

## Undo

Revert the commits of this work item, newest first, from its close commit back to the commit that opened it
(`68335b2`). In order: `docs: close`, `docs: record review` (`d0a8c9f`), `feat: sort and filter song rows by hearts,
title, artist or playlist order` (`667192c`), and `docs: open` (`68335b2`). The roadmap row returns to `not started`
with the revert. Nothing is stored in the browser for the sort or the filter, so nothing is left behind.

## Needs you

- Install the script in a userscript manager and try the four steps of "Try it".
- Decide D3: keep "custom order" as the playlist order, or ask for drag and drop as a separate item (see `questions.md`).
- Check whether the bottom panel covering the lowest visible row is acceptable.
- Scroll a long playlist after sorting, to see whether any row leaves its place (reviewer finding F1).

## Lessons

- The survey before the spec found the title and artist selectors and that all rows share one parent. The reorder
  risk stayed open until the review; a long-scroll check belongs in the task acceptance from the start.
- Each browser check pasted the whole script again after a full page load. A short loader would make these checks cheaper.

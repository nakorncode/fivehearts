---
id: 20261208-1534-userscript-sort-filter
status: done
created: 2026-12-08T15:34:48+07:00
kind: feature
---

# Sort and filter the song rows on the page by hearts, title, artist or playlist order

## Problem

The rows of a playlist or of search results show each song's hearts, but the owner cannot order or filter them by
those hearts, by title or by artist. The owner wants to see, for example, the songs rated 3 or more first, or the
songs not rated yet.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Sort and filter apply to the song rows of playlist and search pages (`ytmusic-responsive-list-item-renderer` with a song id). The queue is not changed; R22 plays a sorted list | The queue is YouTube's own play order; changing its DOM would not change what plays | assistant |
| D2 | Sort keys: playlist order, hearts high to low, hearts low to high, title A to Z, artist A to Z. Ties keep the playlist order. An unrated song counts as 0 hearts. Title and artist compare without regard to case | Covers the item's keys | assistant |
| D3 | "Custom order" in the item is the playlist order kept from the first view of the page. Reordering rows by hand is not built | Custom order by hand needs drag and drop, which is more than this item | proposed: the playlist-order key is the nearest form of custom order that needs no new interaction |
| D4 | Filter in the current category: all songs, not rated, rated (1 or more), 3 or more, 5 only | Covers the owner's use of the hearts | assistant |
| D5 | Sorting moves the rows inside the page; a row is moved only when its place differs from the wanted order, so the observer cannot loop | Same no-loop rule as R18 and R19 | assistant |
| D6 | The sort and filter choices are kept in memory for the page view and not stored | Keeps storage to the library and the category | assistant |
| D7 | Rows are sorted inside their own parent element, so each shelf is sorted separately. YouTube's own index numbers do not follow the new order | Moving the numbers would mean changing YouTube's own column | assistant |
| D8 | A rating click re-applies the sort and the filter, so rows can move after a click when the sort or filter depends on hearts | The list must match the hearts shown | assistant |

Withdrawn: sorting the queue; drag and drop reordering; storing the sort choice.

## Acceptance

- [x] `node --test userscript/test/fivehearts.test.js` passes, covering `orderSongs` (each key, ties keep the playlist order, unrated counts as 0, case does not change title order) and `matchesFilter` (each filter key, including unrated and 5 only)
- [x] `node --check userscript/fivehearts.user.js` passes
- [x] In the browser on the playlist page: sort by title puts the titles in order; sort by playlist order restores the original sequence of song ids; the filter "not rated" shows only the rows with no hearts in the current category
- [x] In the browser: sort by hearts high to low puts the highest rated row first after a rating click
- [x] `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` still pass (the Rust code is unchanged)

## Out of scope

- Sorting or filtering the queue (R22)
- Drag and drop reordering (see D3)
- Storing the sort or filter choice
- Album and artist rows on other pages (see R19 D8)

## Technical shape

The single file gets two pure functions for tests: `orderSongs(items, key)` takes objects with `songId`, `title`,
`artist`, `hearts` and `index`, and returns a new array in the wanted order; `matchesFilter(hearts, key)` returns a
boolean. The page code reads each row's title and artist text, keeps each row's original index in a WeakMap taken
at first sight, and applies the sort and the filter in `refreshAll`. The sort and filter selects are added to the
R20 bar control.

## Risks and unverified facts

- YouTube may re-render rows and reset their order after a while. A row moved to the end stayed in place for 2.5 seconds
  in the survey; a longer check is needed. A reset would show up as the list no longer matching the chosen sort.
- The title selector `.title-column yt-formatted-string` and the artist selector `.secondary-flex-columns yt-formatted-string`
  (or `a`) were seen on the playlist page only; on search results they are not checked.
- The R20 bar control is already a floating panel; two more selects make it wider. A screenshot settles it.

## Provenance

- docs/work/20261208-1518-userscript-list-hearts (R19: the row controls)
- docs/work/20261208-1532-userscript-categories (R20: the category the hearts show)
- docs/ROADMAP.md (R21)

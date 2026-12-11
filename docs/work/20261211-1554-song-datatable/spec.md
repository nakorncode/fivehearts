---
id: 20261211-1554-song-datatable
status: done
created: 2026-12-11T15:54+07:00
kind: feature
---

# Replace Play by hearts with a sortable song table

## Problem

The menu has two ways to pick songs. Play by hearts is a form that fetches and plays a filtered list, and Show songs
opens a table of the same songs with checkboxes. The table has no sort and no filter of its own, and the form repeats
its job. The owner wants one song table with sort and filter, and playback that follows the table.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Remove the Play by hearts entry and its panel: the category, the Between and Exactly tabs, the bounds, the sort, the count, Fetch and play, and Back. | The owner asked for it: the form goes and the table replaces it. | the owner's words, 2026-12-11 |
| D2 | Show songs is the only entry for songs. It opens the table with no filter carried over from the menu. | The table now holds the filter. | the owner's words, 2026-12-11 |
| D3 | A click on a column header sorts the table by that column; a second click on the same header reverses the order. The columns are Song, Artist, Album, and one per category. The default is Song ascending. | A table of songs needs a sort by any column, and a header click is the usual way. | assistant |
| D4 | The table filters by category, Lowest hearts and Highest hearts (1 to 5). The Between and Exactly tabs go: an exact match is the same value for both. | It keeps the same filter in fewer controls. The owner did not choose between this and keeping the tabs. | proposed by assistant |
| D5 | Play selected and Play all matching play in the table's current sort order. Play all matching, shuffled plays the matching songs in random order. | The owner asked that play always follow the latest sort. | the owner's words, 2026-12-11 |
| D6 | Play all matching covers every matching song, not only the page shown. Paging stays at 100 songs a page. | The old form played every matching song; paging is only for display. | assistant |
| D7 | Changing a filter clears the selection. Sorting keeps it. | A filter change can hide checked songs, and playing a hidden song would surprise the owner. | assistant |
| D8 | The sort lasts while the table's page is open. The filter goes back to Overall, 1 to 5 each time the table opens. Neither is saved. | Saving them adds stored data for little gain. D2 resets the filter on each open. | assistant |
| D9 | The Recently loved sort and the sort list of the form go with it. Loved dates stay stored, and play no longer uses them. | The form was the only caller. | proposed by assistant |
| D10 | Play uses the order it is given. Shuffle is the only reordering left in play. | One place decides the order: the table. | assistant |

Withdrawn: keep the Between and Exactly tabs (D4); a Loved column, or a sort by loved date (D9); virtual scrolling
instead of paging (D6); saving the sort, the filter or the selection between page loads (D8).

## Acceptance

- [x] The menu lists Show songs and no Play by hearts entry, no Back button and no browse panel. Proven by the end-to-end
      tests.
- [x] Show songs opens the table with the Overall category, Lowest 1, Highest 5, sorted by Song ascending. Proven by an
      end-to-end test.
- [x] A click on a column header sorts the rows by that column, a second click reverses the order, and the header reports
      its sort. Proven by unit tests and an end-to-end test.
- [x] Changing the category, Lowest or Highest narrows the rows, returns to page 1 and clears the selection. Proven by
      unit tests.
- [x] Play selected plays the checked songs in the current sort order, and the queue on the page shows them in that
      order. Proven by an end-to-end test.
- [x] Play all matching plays every matching song in the current sort order, including songs on other pages. Proven by
      a unit test.
- [x] Play all matching, shuffled plays every matching song once, in random order. Proven by a unit test with a fixed
      random function.
- [x] `npm --prefix extension run check` passes, and `npm --prefix extension run e2e` passes.
- [x] The screenshots of the menu and of the table are viewed.

## Out of scope

- The vision text. Its Browsing paragraph describes the removed form; changing it is the owner's call and runs through
  loom-setup-vision.
- Saving the sort, the filter or the selection between page loads (D8).
- A Loved column, or sorting by the loved date (D9).
- Changing the page size, or adding virtual scrolling (D6).
- Any change to the stored formats or to the sync store.

## Technical shape

Sorting is a pure function over the table rows, in the song table module, and is unit tested. The table dialog owns its
sort and its filter: it draws the sortable headers and the filter controls, and passes the ids in table order to play.
Play takes the order it is given; the shuffled button asks for shuffle. The menu keeps only Show songs, and the page drops
the browse members it passed to the menu. The sort keys that only the form used are removed from play last, once nothing
calls them.

## Registration points

- none. GLOSSARY.md is not touched: no new term is needed.

## Risks and unverified facts

- The fetch returns the songs in the order they were asked for. The end-to-end test checks the queue order against the
  table order; if that fails, play needs its own sort step.
- Sorting a few thousand rows on each header click is expected to be fast. Not measured.
- A library with many categories gives many columns. The table has no width limit yet.

## Provenance

- docs/work/20261211-0926-song-table: the table this work extends (R43).
- docs/work/20261211-1100-browse-and-play: the form this work removes (R40, renamed R41).
- The owner's words, 2026-12-11.

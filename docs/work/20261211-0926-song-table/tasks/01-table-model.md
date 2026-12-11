---
id: 01
status: done
blocked_by: []
owns: [extension/src/songtable.ts, extension/test/songtable.test.ts]
---

# Table model: rows, paging and selection

## Goal

A pure module builds the table rows for a filter and handles paging and selection.

## Approach

Create extension/src/songtable.ts with these exports. Import selectSongs, getHearts, getLoved and categoryNames
from extension/src/library.ts, and DetailsMap from extension/src/details.ts.

- type SongRow = { videoId: string; title: string; artist: string; album: string; loved: number | undefined;
  hearts: Record<string, number> }.
- tableRows(library, details, category, lowest, highest): SongRow[]. The rows are the songs of selectSongs,
  in that order. Title, artist and album come from details, or "" when missing. hearts holds one entry for each
  name of categoryNames(library), with getHearts for that song.
- pageOf<T>(rows: T[], page: number, size = 100): { rows: T[]; page: number; pages: number }. pages is at least 1.
  The page is clamped to the range 0 to pages minus 1. An empty list gives rows [] and pages 1.
- toggle(selected: Set<string>, videoId: string): Set<string>. Returns a new set.
- setAll(selected: Set<string>, videoIds: string[], on: boolean): Set<string>. Returns a new set.
- untitled(rows: SongRow[]): string[]. The videoIds of rows whose title is "".

Create extension/test/songtable.test.ts with node:test, one test per export, asserting: the row order and the
hearts columns in a library with two categories; details filling title, artist and album; a missing detail
giving ""; paging of 250 rows giving 3 pages with 100, 100 and 50; a page past the end clamped; an empty list
giving 1 page; toggle and setAll returning new sets and not changing the input; untitled listing only the
empty titles.

## Acceptance

- [x] Every export has a test that asserts the rules above.
- [x] `npm --prefix extension run check` passes.

## Notes

The dialog and its wiring are in tasks 02 and 03.

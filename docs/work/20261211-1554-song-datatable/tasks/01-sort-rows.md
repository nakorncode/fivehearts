---
id: 01
status: done
blocked_by: []
owns: [extension/src/songtable.ts, extension/test/songtable.test.ts]
---

# Sort the song rows by a column

## Goal

A pure function sorts song rows by a column and a direction, for the table to use. Nothing else changes.

## Acceptance

- [x] A test is written first for each case, and fails before the function exists: text columns ascending and
      descending; a category column by hearts ascending and descending; empty text sorts last in both directions; equal
      values fall back to title ascending, then video id ascending; a missing category value counts as zero; the input
      array is not changed.
- [x] `sortRows` and the type `TableSort` are exported from the song table module.
- [x] `npm --prefix extension run check` passes.

## Notes

- In `extension/src/songtable.ts` add `export type TableSort = { column: string; direction: "asc" | "desc" };` and
  `export function sortRows(rows: SongRow[], sort: TableSort): SongRow[]`, which returns a new array.
- Column keys "title", "artist" and "album" compare text. Any other key is a category name: compare the row's hearts for
  that category, with a missing value counted as 0.
- Text uses `localeCompare`, as the sort in `extension/src/play.ts` does. Empty text sorts last whichever the direction.
- Ties: title ascending, then video id ascending. The direction does not reverse the tie break.
- Tests go in `extension/test/songtable.test.ts`, with `node:test` like the other tests there.
- Run the test file alone while working. Send each run's output to a file in the scratchpad and read the totals from the
  file. At the end run `npm --prefix extension run check` once, in the foreground, and read its totals from a file.
- Run before the change: `songtable.test.ts` failed to load, `SyntaxError: ... does not provide an export named 'sortRows'`.
  After the change: songtable.test.ts 15 pass, 0 fail; `check` 138 pass, 0 fail (typecheck, build, test all exit 0).

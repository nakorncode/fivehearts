---
id: 01
status: done
blocked_by: []
owns: [extension/src/table-columns.ts, extension/src/songtable.ts, extension/src/table-rows.ts, extension/src/table-dialog.ts, extension/test/table-columns.test.ts, extension/test/songtable.test.ts, extension/test/table-rows.test.ts, extension/test/table-dialog.test.ts, extension/test/table-state.test.ts]
---

# Give category columns their own key, so a category name can be any name

## Goal

A category column is keyed `category:<name>` for sorting, for its cells and for its header, and song columns keep
their word keys. No category name collides with a song column.

## Acceptance

- [x] `categoryColumnKey("loved")` returns `category:loved`; `categoryNameOf("category:loved")` returns `loved`;
  `categoryNameOf("loved")` returns `null`. `columnsFor` builds its category ids with `categoryColumnKey`.
- [x] `sortRows` by `category:loved` sorts on the hearts of the category `loved`, and ties fall back as before.
- [x] A category named `loved`, `changed`, `plays`, `title`, `artist`, `album` or `lastPlayed` renders its hearts in a
  heart cell, not a date or text cell, and its heart click calls `host.rate` with the name, not the key.
- [x] The song columns still sort and render as before, with keys `title`, `artist`, `album`, `plays`, `lastPlayed`,
  `loved` and `changed`.
- [x] No stored data is written by this change: the sort key lives only in memory.
- [x] Every test that used a category name as a sort key now uses the prefixed key, and passes.

## Notes

- `table-columns.ts`: export `CATEGORY_PREFIX = "category:"`, `categoryColumnKey(name: string): string` and
  `categoryNameOf(key: string): string | null` (null when the key lacks the prefix). `columnsFor` builds its category
  ids with `categoryColumnKey`.
- `songtable.ts` `compareColumn`: before the final heart lookup, when the column starts with the prefix, read the
  name with `categoryNameOf` and look up `a.hearts[name]` and `b.hearts[name]`. Keep the text, plays, lastPlayed,
  loved and changed branches as they are. The rows' `hearts` map stays keyed by category name.
- `table-rows.ts`: `cellContent` decides a heart cell with `categoryNameOf(column) !== null`, not with `SONG_COLUMNS`.
  `heartButtons` takes the name: `iconFor(icons, name)`, `row.hearts[name]`, and `onRate(row.videoId, name, level)`.
  Its `aria-label` keeps the label it gets from the header.
- `table-dialog.ts`: `columnKey(column)` returns `column.id` (the prefixed key for categories, the word for others).
  `headerLabel` passes the name, from `categoryNameOf(column.id)`, to `host.label`. Remove the unused `categories`
  pair list at line 254 if nothing reads it, or key it with `categoryColumnKey`.
- Update the tests that build the table with category names as sort or column keys, so they use the prefixed key.
- Tests first, one file at a time: `node --test test/table-columns.test.ts`, `test/songtable.test.ts`,
  `test/table-rows.test.ts`, `test/table-dialog.test.ts`, `test/table-state.test.ts`.
- Do not write HTML strings. Do not change other files.

## Result

Tests (node --test, one file each): table-columns 20 pass, 0 fail; songtable 40 pass, 0 fail; table-rows 21 pass,
0 fail; table-dialog 33 pass, 0 fail; table-state 12 pass, 0 fail.
`npm --prefix extension run check`: exit 0, 372 tests pass, 0 fail.
The category column key is `category:<name>`; song keys are unchanged. The table-dialog pair list at the former
line 254 is read by the filter select in table-bars.ts, so it stays keyed by name.

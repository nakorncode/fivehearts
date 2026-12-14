---
id: 04
status: done
blocked_by: []
owns: [extension/src/table-columns.ts, extension/test/table-columns.test.ts]
---

# Column order: a device setting that places the columns, with Song always first

## Goal

`table-columns.ts` can order a column list by a saved order, move one column, and load and save the saved order on this
device. Song stays first whatever the saved order says.

## Acceptance

- [x] `ORDER_KEY` is exported and equals `"fivehearts.columnorder.v1"`. Test: `table-columns.test.ts`.
- [x] `orderedColumns(defs, saved)` returns the non-hideable columns first, in their default order, then the hideable columns sorted by their index in `saved`. A hideable column missing from `saved` goes after the saved ones, in its default order. Ids in `saved` that match no column are ignored. Test: `table-columns.test.ts`.
- [x] `moveColumn(order, id, to)` returns a new array with `id` moved to index `to`, with `to` clamped to the array's bounds. It returns a copy when `id` is not in `order`, and it does not change its argument. Test: `table-columns.test.ts`.
- [x] `loadOrder(storage)` returns the saved array of strings with duplicates removed. Blocked storage, bad JSON, a non-array, and non-string entries give `[]` or drop the entry. Test: `table-columns.test.ts`.
- [x] `saveOrder(storage, order)` writes the JSON array under `ORDER_KEY` and returns `false` instead of throwing when storage refuses. Test: `table-columns.test.ts`.
- [x] The existing exports (`columnsFor`, `toggleHidden`, `isShown`, `loadHidden`, `saveHidden`, `COLUMNS_KEY`, and the category helpers) keep their behaviour.

## Notes

- Import `StorageLike` from `./library.ts`, as `loadHidden` already does.
- `orderedColumns` keeps the default order for every column that is not in `saved`, using the index in `defs` as the tie-break.
- Example: `orderedColumns([title, artist, album, category:overall], ["category:overall", "album"])` gives `title, category:overall, album, artist`.
- Tests first, in `test/table-columns.test.ts`, then the change. Run `node --test test/table-columns.test.ts` from `extension/`, output to a file in the scratchpad, and read the totals from it.
- At the end run `npm --prefix extension run check` in the foreground with a 600000 ms timeout, output to a file in the scratchpad. It must pass.
- Do not write HTML strings. Do not change any other file. Do not change this task's status or ticks.

## Result

- `node --test test/table-columns.test.ts`: 39 tests, 39 pass, 0 fail. Output: `C:/Users/nakorncode/AppData/Local/Temp/claude/s/597808235330/scratchpad/t04-columns.txt`.
- `npm --prefix extension run check`: pass (exit 0), 407 tests, 407 pass, 0 fail. Output: `C:/Users/nakorncode/AppData/Local/Temp/claude/s/597808235330/scratchpad/t04-check.txt`.
- Added `ORDER_KEY`, `orderedColumns`, `moveColumn`, `loadOrder` and `saveOrder` to `extension/src/table-columns.ts`; existing exports are unchanged.

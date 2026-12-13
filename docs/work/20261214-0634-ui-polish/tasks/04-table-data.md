---
id: 04
status: done
blocked_by: [02]
owns: [extension/src/table-columns.ts, extension/src/songtable.ts, extension/src/table-state.ts, extension/test/table-columns.test.ts, extension/test/songtable.test.ts, extension/test/table-state.test.ts]
---

# Give the song table its column list, its device-only column choice and two date sorts

## Goal

The song table has one list of columns, a column choice kept on this device, and sorts by the loved and
changed dates.

## Acceptance

- [x] `columnsFor(["overall", "slow"])` labels are, in order: `Song`, `Artist`, `Album`, `Total played`,
  `Last played`, `Date loved`, `Last changed`, `Overall`, `slow`.
- [x] Only `Song` is not hideable. `toggleHidden(hidden, "title")` returns `hidden` unchanged.
- [x] `toggleHidden` twice returns the original list; the result has no duplicates and is sorted.
- [x] `loadHidden` drops non-string entries and returns `[]` for bad JSON or blocked storage.
- [x] `saveHidden` returns `false` and does not throw when `setItem` throws.
- [x] `sortRows` by `loved`, asc and desc, puts rows without a date last in both directions; ties fall back to title, then video id.
- [x] `sortRows` by `changed` behaves the same way.
- [x] The existing `songtable` and `table-state` tests pass.

## Notes

- New `src/table-columns.ts`:
  - `type ColumnDef = { id: string; label: string; hideable: boolean }`.
  - `columnsFor(categories: string[]): ColumnDef[]`: the fixed columns with ids `title`, `artist`, `album`,
    `plays`, `lastPlayed`, `loved`, `changed`, then one per category with id `category:<name>`. Label for `overall`
    is `Overall`; any other category uses its name. Only `title` is `hideable: false`.
  - `COLUMNS_KEY = "fivehearts.columns.v1"`; `loadHidden(storage: StorageLike): string[]` and `saveHidden(storage, hidden): boolean`
    with the same try rules as `icons.ts`; `toggleHidden(hidden: string[], id: string): string[]`; `isShown(hidden: string[], id: string): boolean`.
  - Imports end in `.ts`; `StorageLike` is a type import from `"./library.ts"`.
- `src/songtable.ts`: `SongRow` gains `loved?: number` and `changed?: number` (seconds). `compareColumn`
  handles `loved` and `changed` as numbers, and a missing value sorts last whatever the direction. Read
  `compareColumn` and `sortRows` first; keep the tie-break as it is.
- `src/table-state.ts`: `applySort` accepts `loved` and `changed`. Keep `nextSort` as it is.
- Tests first, one file at a time: `node --test test/table-columns.test.ts`, then `test/songtable.test.ts`,
  then `test/table-state.test.ts`.
- Do not write HTML strings. Do not change other files.

## Result

- Added `src/table-columns.ts` (columns, hidden list, device store with the icons.ts try rules) and its tests.
- `src/songtable.ts`: `SongRow.changed?: number`; `compareColumn` sorts `loved` and `changed` as numbers with a missing date last in both directions.
- `src/table-state.ts`: comment only; `applySort` already takes any column string.
- Tests: `table-columns.test.ts` 17/17 pass; `songtable.test.ts` 35/35 pass; `table-state.test.ts` 12/12 pass.
- `npm --prefix extension run check`: exit 0, 322 tests pass, 0 fail.

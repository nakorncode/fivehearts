---
id: 02
status: open
blocked_by: [01]
owns: [extension/src/table-state.ts, extension/test/table-state.test.ts]
---

# Hold the song table's state in signals

## Goal

The song table's state (filter, sort, page, selection and the matching rows) lives in one module of framework signals.
The rules that change it are plain functions and are tested without any DOM.

## Acceptance

- [ ] Tests are written first and fail before the module exists: `nextSort` on a new column gives ascending; `nextSort` on the same column flips the direction; `applyFilter` clears the selection and returns to page 0; a sort change keeps the selection.
- [ ] `createTableState` returns signals named `filter`, `sort`, `page`, `selected` and `rows`.
- [ ] `TableFilter` is exported from this module, and the song table module keeps re-exporting it so existing imports still work.
- [ ] The check passes: `npm --prefix extension run check` exits 0 with every test passing.

## Notes

- New file `extension/src/table-state.ts`. Import `signal` from `@preact/signals`. Import the row type and `sortRows` from the existing song table module; do not change that module's rules.
- `export function nextSort(current: TableSort, column: string): TableSort`: a new column gives `{ column, direction: "asc" }`; the same column flips asc and desc.
- `export function createTableState(): TableState`, where `TableState` holds the five signals. The initial filter is `{ category: "", lowest: 1, highest: 5 }` and the initial sort is `{ column: "title", direction: "asc" }`.
- `export function applyFilter(state: TableState, next: TableFilter, rowsFor: (filter: TableFilter) => SongRow[]): void` sets the filter, sets the rows to `sortRows(rowsFor(next), state.sort.value)`, clears the selection and sets the page to 0.
- `export function applySort(state: TableState, column: string): void` sets the sort with `nextSort`, re-sorts the rows, and keeps the selection and the page.
- Tests go in `extension/test/table-state.test.ts`, with `node:test` as the other tests do. Run this file alone while working, with its output sent to a file in the scratchpad, and read the totals from that file.
- Run the check once at the end, in the foreground, with a 600000 ms timeout, and read its totals from a file.

---
id: 02
status: done
blocked_by: [01]
owns: [extension/src/table-state.ts, extension/test/table-state.test.ts]
---

# Hold the song table's state in signals

## Goal

The song table's state (filter, sort, page, selection and the matching rows) lives in one module of framework signals.
The rules that change it are plain functions and are tested without any DOM.

## Acceptance

- [x] Tests are written first and fail before the module exists: `nextSort` on a new column gives ascending; `nextSort` on the same column flips the direction; `applyFilter` clears the selection and returns to page 0; a sort change keeps the selection.
- [x] `createTableState` returns signals named `filter`, `sort`, `page`, `selected` and `rows`.
- [x] `TableFilter` is defined in this module with the same three fields as the dialog's type. Task 05 makes the dialog module re-export it.
- [x] The check passes: `npm --prefix extension run check` exits 0 with every test passing.

## Notes

- New file `extension/src/table-state.ts`. Import `signal` from `@preact/signals`. Import the row type and `sortRows` from the existing song table module; do not change that module's rules.
- `export function nextSort(current: TableSort, column: string): TableSort`: a new column gives `{ column, direction: "asc" }`; the same column flips asc and desc.
- `export function createTableState(): TableState`, where `TableState` holds the five signals. The initial filter is `{ category: "", lowest: 1, highest: 5 }` and the initial sort is `{ column: "title", direction: "asc" }`.
- `export function applyFilter(state: TableState, next: TableFilter, rowsFor: (filter: TableFilter) => SongRow[]): void` sets the filter, sets the rows to `sortRows(rowsFor(next), state.sort.value)`, clears the selection and sets the page to 0.
- `export function applySort(state: TableState, column: string): void` sets the sort with `nextSort`, re-sorts the rows, and keeps the selection and the page.
- Tests go in `extension/test/table-state.test.ts`, with `node:test` as the other tests do. Run this file alone while working, with its output sent to a file in the scratchpad, and read the totals from that file.
- Run the check once at the end, in the foreground, with a 600000 ms timeout, and read its totals from a file.
- Ran `node --test test/table-state.test.ts`: before the module, ERR_MODULE_NOT_FOUND; after, 7 pass, 0 fail. Check: 150 pass, 0 fail, exit 0.
- The spec asked for a re-export from the song table module, which does not define `TableFilter`. The lead changed this task after the run: `TableFilter` is now defined in the state module, so there is no import cycle. After that change the state tests gave 7 pass, 0 fail, and the typecheck exit 0; the full check gave 150 pass, 0 fail, exit 0.

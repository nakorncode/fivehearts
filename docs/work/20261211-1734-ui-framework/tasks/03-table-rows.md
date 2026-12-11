---
id: 03
status: done
blocked_by: [02]
owns: [extension/src/table-rows.ts, extension/test/table-rows.test.ts]
---

# Render the song table's header and rows with the framework

## Goal

The table's column header (sort buttons with `aria-sort`), the select-all box and the list of rows for one page are
rendered by a framework component. The component takes props and calls no state directly.

## Acceptance

- [x] Tests are written first and fail before the module exists: the header has one sortable button per column, with the sorted column's `aria-sort` set to `ascending` or `descending` and the others `none`; a row shows one heart per point, or `-` when the count is zero; a row checkbox has the label `Select <title or video id>`; the select-all box has the label `Select all on this page`.
- [x] The component renders into a container under the jsdom environment, and a test helper waits for the render before it asserts.
- [x] The check passes: `npm --prefix extension run check` exits 0 with every test passing.

## Notes

- New file `extension/src/table-rows.ts`. Import `h` from `preact` and call it instead of writing JSX; the test script cannot read JSX.
- `export type TableRowsProps` holds: `columns` (an array of `[column, label]` pairs: Song, Artist, Album, then one per category), `sort` (the current `TableSort`), `rows` (the rows of one page), `selected` (a `Set` of video ids), `allOnPage` (a boolean), and the callbacks `onSort(column)`, `onToggle(videoId, on)` and `onSelectPage(on)`.
- `export function tableRows(props: TableRowsProps)` returns the framework element for the `thead` and the `tbody` contents. Keep the existing class names and the existing labels.
- Hearts text: reuse `FILLED` from the library module, repeated for the count, or `-`.
- First check that the framework renders under the jsdom environment with the test runner. Use the same jsdom set-up as the existing table test. Record in the notes what the check showed.
- Run this test file alone while working, with its output sent to a file in the scratchpad, and read the totals from that file.
- Run the check once at the end, in the foreground, with a 600000 ms timeout, and read its totals from a file.
- Run: Preact 11.3.0 under jsdom 31 in Node 24 rendered a table and fired an `onChange` on a dispatched `change` event; the test file first failed with ERR_MODULE_NOT_FOUND for `src/table-rows.ts`, then passed 8 of 8.
- Run: `npm --prefix extension run check` exited 0 with 158 of 158 tests passing (output in the scratchpad, `check-task03.txt`).
- Lead decision: `tableRows` returns a fragment holding the thead and the tbody, because the task asks for their contents. Task 05 places it inside the table element. The header and body cells carry no class names, as in the current dialog, so the end-to-end selector `#fivehearts-table tbody tr td:nth-child(2)` (the title) still holds.

---
id: 03
status: done
blocked_by: [01, 02]
owns: [extension/src/table-dialog.ts, extension/test/table-dialog.test.ts]
---

# Sort, filter and play from the table

## Goal

The song table sorts by a header click, filters by category and hearts, and plays with the three play buttons, with the
order rules of the spec (D3 to D7 and D10).

## Acceptance

- [x] Tests are written first and fail before the change: a header click sorts ascending and a second click on the same
      header reverses it; the header reports its sort in its aria-sort attribute; changing the category, Lowest or
      Highest returns to page 1 and clears the selection; sorting keeps the selection.
- [x] Play selected (N) passes the checked songs in the table's sort order with the order "given".
- [x] Play all matching (N) passes every matching song, on every page, in the table's sort order with "given".
- [x] Play all matching, shuffled (N) passes every matching song with the order "shuffle".
- [x] The dialog's sort starts on Song ascending each time the dialog is created, and keeps the last sort while the page is
      open.
- [x] `npm --prefix extension run check` passes.

## Notes

- Use `sortRows` from the song table module (task 01) for the order. Use the order "given" from task 02 for the two play
  buttons that follow the table, and "shuffle" for the shuffled one.
- Header buttons: each column header holds a button with the column's label. The header `th` reports `aria-sort`
  "ascending", "descending" or "none".
- Filter controls, in this order: a select labelled "Category" with the category names from the host (shown with the
  host's label function); a select labelled "Lowest hearts" (1 to 5, default 1); a select labelled "Highest hearts" (1 to
  5, default 5). Changing any of them sets the filter, resets the page to 1 and clears the selection.
- The dialog's `open` may still receive a filter from the menu. Use its category, Lowest and Highest. The field `order`
  of the filter is ignored here and is removed in task 04.
- Keep paging (100 a page), the Previous and Next buttons, the select-all box for the page, and the Close button as they
  are.
- Use the host's `rows(filter)` to get the matching songs, then sort them in full before paging.
- Tests go in `extension/test/table-dialog.test.ts`. Follow the helpers that file already has.
- Run the test file alone while working. Send each run's output to a file in the scratchpad and read the totals from the
  file. At the end run `npm --prefix extension run check` once, in the foreground, and read its totals from a file.
- Before: table-dialog.test.ts had 4 pass and 10 fail (no header sort, no filter selects, no shuffled button). After: 14 pass, 0 fail. `npm --prefix extension run check`: 147 pass, 0 fail, typecheck and build clean.
- Test changes: songs get overall hearts 1 to 5 so the default filter keeps them all; the test host applies the filter; the paging and loadDetails tests now expect the title sort order.

---
id: 02
status: done
blocked_by: [1]
owns: [extension/src/page.ts, extension/e2e/extension.test.ts]
---

# Song table: the page's rate function for a category, and the end-to-end test

## Goal

When this task is done, the song table's rate function saves a rating for the category it is given, and the end-to-end
suite sets a row's hearts and sees them change.

## Acceptance

- [x] The page's rate function takes an optional category and saves with it, falling back to the active category when none is given. The loved-date rule stays the same. The active category is not changed by a rating from the table.
- [x] The table host in `page.ts` passes a rate function that calls it with the category of the cell. Checked by reading the wiring.
- [x] One end-to-end test opens the table, clicks a heart of a row, and checks that the row's hearts show the new count and that the saved ratings changed.
- [x] Existing end-to-end tests pass, with their expected values updated only where the hearts display changed to five buttons.
- [x] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [x] `npm --prefix extension run e2e` passes, and the table screenshot is looked at.

## Notes

- Task 01 must be done first. Read its result before editing.
- The page's `rate` function is in `page.ts` near the `setHearts` call. Add the category as an optional parameter; the page's own buttons keep calling it without one.
- The e2e file reads hearts as text in some tests, for example the page's Rate buttons. The table's hearts are now buttons; update those checks to the new labels from D5 only where the table is read.
- Run the end-to-end suite once in the foreground with a 600000 ms timeout, and send its output to a file in C:\Users\nakorncode\AppData\Local\Temp\claude\s\244596562274\scratchpad. Look at extension/e2e/screenshots/table.png.
- Do not commit. The lead commits.

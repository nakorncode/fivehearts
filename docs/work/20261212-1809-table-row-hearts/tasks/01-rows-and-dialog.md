---
id: 01
status: done
blocked_by: []
owns: [extension/src/table-rows.ts, extension/test/table-rows.test.ts, extension/src/table-dialog.ts, extension/test/table-dialog.test.ts, extension/src/table-state.ts, extension/test/table-state.test.ts]
---

# Song table: five heart buttons per category cell, and the in-place update

## Goal

When this task is done, each category cell shows five heart buttons, a click sets that category's hearts, and the
table's row keeps its place and shows the new hearts without filtering again.

## Acceptance

- [x] Each category cell holds five buttons: filled hearts for the count and outlined hearts for the rest. A zero shows five outlined hearts. A unit test reads the cell text and the buttons.
- [x] A click on button n calls the rate callback with the song, the category and n. A click on the current count calls it with 0. A unit test covers both.
- [x] The button label is "Rate n of 5 hearts: <title>, <category label>". A unit test reads two labels.
- [x] After a rating, the row's hearts change in the table state, the row stays in the rows, and the rows are not filtered again. A unit test of the table state covers the in-place update and a unit test of the dialog covers that the row stays.
- [x] The host gets a rate function that the dialog calls with the song, the category and the level. The dialog's host type is updated, and its test host supplies the function.
- [x] Each test file in owns passes when run alone, with its output in a file and its totals read from the file.
- [x] `npm --prefix extension run check` passes, and its totals are read from the output file. The page does not yet pass the rate function, so check may fail typechecking in page.ts; report the exact error lines and do not change page.ts.

## Notes

- Read `table-rows.ts` and its test first. The category cell is built in `cellContent`, which now returns text for
  the hearts; the hearts cell becomes a list of five buttons.
- Keep the Preact calls as `h()`; no HTML strings. Use the existing `FILLED` text for filled hearts, and an outline
  heart character for the rest, defined as a constant in `table-rows.ts`.
- The in-place update is a pure function in `table-state.ts`: it takes the rows, a video id, a category and the new
  level, and returns the rows with that row's hearts changed. Do not filter in it.
- The dialog calls that function after the host's rate function returns; it does not call `applyFilter` or
  `refreshRows`.
- Run one test file at a time while you work, and send each run's output to a file in C:\Users\nakorncode\AppData\Local\Temp\claude\s\244596562274\scratchpad. Run the check once at the end in the foreground with a 600000 ms timeout, and send its output to a file too.
- Do not commit. The lead commits.

## Closing note

- The commit breaks the typecheck of page.ts, which does not yet pass the rate function. Task 02 adds it, so the item is only whole after task 02.
- The lead changed the heart button label to fall back to the video id for an untitled row, as the checkbox label does. The spec's label names the title; the fallback is the only change.

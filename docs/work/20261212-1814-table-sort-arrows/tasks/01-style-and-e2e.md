---
id: 01
status: done
blocked_by: []
owns: [extension/src/table-dialog.ts, extension/test/table-dialog.test.ts, extension/e2e/extension.test.ts]
---

# Song table: triangle rules for the sorted header, and an end-to-end check

## Goal

When this task is done, the sorted header of the song table shows an up or down triangle from a style rule that reads
`aria-sort`, and an end-to-end test reads the triangle from the page.

## Acceptance

- [x] The table dialog's style string has a rule that draws an up triangle on the header button whose `aria-sort` is ascending, and a down triangle when it is descending. A unit test reads the style string and finds both rules.
- [x] An end-to-end test opens the table and reads the border widths of the sorted header's `::after`, which is an up triangle for the default sort. It clicks the same header and finds a down triangle. It reads another header and finds none.
- [x] The header text and accessible names are unchanged. The existing unit tests of the table dialog and the end-to-end tests pass without a change to their expected text.
- [x] Each test file in owns passes when run alone, with its output in a file and its totals read from the file.
- [x] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [x] `npm --prefix extension run e2e` passes, and the table screenshot is looked at.

## Notes

- The first attempt used the text glyphs ▲ and ▼ in CSS `content`. Chrome counts generated text in a button's accessible
  name, so the header became "Song ▲" and 14 e2e tests failed on their column lookups. The triangles now use borders on
  `::after` with empty content (spec D2).
- The triangles are drawn by CSS only. The header's text in `table-rows.ts` is unchanged.
- Run one test file at a time while you work, and send each run's output to a file in C:\Users\nakorncode\AppData\Local\Temp\claude\s\244596562274\scratchpad.
- The lead applied the change after the implementer's attempt, and ran the checks through the tester.

---
id: 01
status: open
blocked_by: []
owns: [extension/src/table-dialog.ts, extension/test/table-dialog.test.ts, extension/e2e/extension.test.ts]
---

# Song table: arrow rules for the sorted header, and an end-to-end check

## Goal

When this task is done, the sorted header of the song table shows ▲ or ▼ from a style rule that reads `aria-sort`, and
an end-to-end test reads the arrow from the page.

## Acceptance

- [ ] The table dialog's style string has a rule that adds ▲ after the header button whose `aria-sort` is ascending, and a rule that adds ▼ when it is descending. A unit test reads the style string and finds both rules.
- [ ] An end-to-end test opens the table and reads the computed `::after` content of the sorted header's button, which is ▲ for the default sort. It clicks the same header and reads ▼. It reads the other headers' `::after` and finds no arrow.
- [ ] The header text and accessible names are unchanged. The existing unit tests of the table dialog and the end-to-end tests pass without a change to their expected text.
- [ ] Each test file in owns passes when run alone, with its output in a file and its totals read from the file.
- [ ] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [ ] `npm --prefix extension run e2e` passes, and the table screenshot is looked at.

## Notes

- Read the STYLE string in `table-dialog.ts` first. The header rule is `#fivehearts-table th button { ... }`. Add the two
  arrow rules next to it, selecting `th[aria-sort="ascending"] button::after` and `th[aria-sort="descending"] button::after`,
  with the content as a string literal in CSS: `" ▲"` and `" ▼"`.
- The arrows are drawn by CSS only. Do not change the header's text in `table-rows.ts`.
- In the end-to-end test, read the pseudo-element with `getComputedStyle(element, "::after").content` inside
  `page.locator(...).evaluate`, and compare with the quoted glyph. Do not guess the selector: the table's header buttons
  are found the way the other end-to-end tests find them, for example by their column text.
- Run one test file at a time while you work, and send each run's output to a file in C:\Users\nakorncode\AppData\Local\Temp\claude\s\244596562274\scratchpad. Run the check once at the end in the foreground with a 600000 ms timeout, and the e2e suite once in the foreground with a 600000 ms timeout; send both outputs to files too.
- Do not commit. The lead commits.

---
id: 02
status: done
blocked_by: [1]
owns: [extension/src/page.ts, extension/e2e/extension.test.ts]
---

# Song table: the menu opens on All, and the end-to-end tests

## Goal

When this task is done, Show songs from the menu opens the table on All, the table's play uses the Overall loved dates
under All, and the end-to-end suite checks the new default.

## Acceptance

- [x] The menu's Show songs opens the table with `category: null` (All), 1 to 5, and the table's own sort. The play category for All is Overall. Checked by reading the opener and by the end-to-end test.
- [x] The table's row builder and the category names in `page.ts` accept `null` and keep their label for Overall.
- [x] The end-to-end test that opened the table on Overall now expects All. Its other checks stay, with their expected values updated only where the default changed.
- [x] An end-to-end check reads the category select: its first option is All, and it is selected when the table opens.
- [x] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [x] `npm --prefix extension run e2e` passes, and the table screenshot is looked at.

## Notes

- Task 01 must be done first: it changes the filter type, which `page.ts` uses. Read its result before editing.
- The opener is the `showSongs` entry in `page.ts`, and the dialog's `open` call sits next to it. The play category is `tableCategory`; for All it is `CATEGORY`.
- The e2e file has a test named "Show songs opens the table on Overall, 1 to 5, sorted by Song ascending". Keep its test order. Rename the title only if its expectations change; the owner may prefer the old name, so note the change in your report.
- Run the end-to-end suite once in the foreground with a 600000 ms timeout, and send its output to a file in C:\Users\nakorncode\AppData\Local\Temp\claude\s\244596562274\scratchpad. Look at extension/e2e/screenshots/table.png.
- Do not commit. The lead commits.

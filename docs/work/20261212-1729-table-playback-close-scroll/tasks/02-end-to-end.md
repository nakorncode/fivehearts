---
id: 02
status: done
blocked_by: [1]
owns: [extension/e2e/extension.test.ts]
---

# Song table end-to-end: the new play pairs, the outside close, and the footer

## Goal

When this task is done, the end-to-end suite checks the two play pairs, the shuffled selection, the close on an outside
click, and the new footer, and the suite passes.

## Acceptance

- [x] A test opens the table, selects a song, and checks that the Selected pair shows Play selected and Play selected shuffled with their counts.
- [x] A test clicks the dark area outside the table's panel and checks that the table closes. The same test clicks inside the panel and checks that the table stays open.
- [x] The existing Escape and Close tests still pass unchanged, or their checks are updated only where the page controls were removed.
- [x] Any test that clicked Previous, Next or read Page N of M now reads the Showing X of Y footer, or drops the check when it only tested paging.
- [x] The infinite scroll is checked end-to-end only if the fixture holds more than 100 songs. If it does not, the report says so and no test is written for it here.
- [x] `npm --prefix extension run e2e` passes, with its totals read from the output file, and the table screenshot is looked at.

## Notes

- Read the table helpers and the table test list before any edit. Keep the order of tests that depend on each other.
- The fixture page is the one the suite loads; check how many songs its queue data holds before you decide on the scroll check.
- The table's screenshot name is in the screenshots folder; keep the existing name if one exists, otherwise use table.png.
- Run the end-to-end suite once, in the foreground, with a 600000 ms timeout, and send its output to a file in C:\Users\nakorncode\AppData\Local\Temp\claude\s\244596562274\scratchpad.
- Do not commit. The lead commits.

## Closing note

- The fixture has two songs, so the infinite scroll is not checked end-to-end. Its checks are the unit tests of the table dialog.
- Added the test that the Selected pair shows both play buttons with counts, and renamed the shuffled test's title to match its button label.
- The e2e suite passes 14 of 14, with the output in the scratchpad t2-e2e-2.txt.

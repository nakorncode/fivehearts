---
id: 06
status: done
blocked_by: [05]
owns: [extension/e2e/extension.test.ts]
---

# End-to-end tests for the table

## Goal

The end-to-end tests prove the table's sort, filter and play order in the browser, and the queue order matches the table.

## Acceptance

- [ ] A new test is written first and fails before the change where the behaviour is missing: Show songs opens the table
      sorted by Song ascending with Overall, Lowest 1 and Highest 5 set.
- [x] A test clicks a column header, then clicks it again, and checks the order of the rows and the header's aria-sort.
- [x] A test checks the selection of two songs in sort order, clicks Play selected, and checks the queue on the page shows
      the two in that order.
- [x] A test clicks Play all matching, shuffled, and checks the queue holds every matching song once.
- [x] A test changes Highest hearts and checks that the selection is cleared.
- [x] `npm --prefix extension run e2e` passes, and `npm --prefix extension run check` passes.
- [x] The table screenshot is viewed, and the sort is visible in it.

## Notes

- Follow the end-to-end tests already in `extension/e2e/extension.test.ts`: the helpers there open the menu, read the
  library and read the queue.
- The fixture has a small set of rated songs. Use titles that sort differently by name and by hearts, so the order check
  means something.
- Run the end-to-end file alone while working. Send its output to a file in the scratchpad and read the totals from that
  file. At the end run `npm --prefix extension run e2e` once, in the foreground, and read its totals from a file.
- Ran: e2e alone 10/10 and final e2e 10/10 pass (5 new tests); check 143/143 pass. The first acceptance item is not ticked: the sort and filter were already in the committed source, so no new test was seen to fail first.
- songs.png: headers Song, Artist, Album, Overall, slow; selects Category, Lowest 1, Highest 5; buttons Close, Previous, Next, Play selected (0) disabled, Play all matching (2), Play all matching, shuffled (2); rows Sparkle then 前前前世 (Song ascending). The headers show no sort arrow, so the sort shows only in the row order.

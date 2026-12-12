---
id: 01
status: done
blocked_by: []
owns: [extension/src/songtable.ts, extension/src/table-state.ts, extension/src/table-dialog.ts, extension/src/table-bars.ts, extension/test/songtable.test.ts, extension/test/table-state.test.ts, extension/test/table-bars.test.ts, extension/test/table-dialog.test.ts]
---

# Song table: two play pairs, a backdrop close, and infinite scroll

## Goal

When this task is done, the table's footer holds the two pairs of play buttons, the table closes on a click outside its
panel, and the table shows its rows in batches of 100 as the owner scrolls. The page controls are gone. Sorting,
filtering and the play sets use every row.

## Acceptance

- [x] The footer's play buttons are, in order: Play selected (N), Play selected shuffled (N), Play all matching (N), Play all matching shuffled (N). The first two form the Selected pair and the last two form the All matching pair; each pair sits in its own container. A unit test reads the labels and the containers.
- [x] Play selected shuffled and Play all matching shuffled call the play host with the shuffle mode. A unit test calls each button and reads the mode it passes.
- [x] The table's root is a backdrop that holds a panel. A press and release on the backdrop closes the table; a press that starts inside the panel does not close it, even when the release lands on the backdrop. A unit test checks these.
- [x] The Previous, Next and Page controls are removed. The footer shows Showing X of Y, with X the shown count and Y the total number of rows.
- [x] The page cut is replaced by two pure helpers in the song table module: one returns the first shown rows for a count, and one returns the next shown count for a total, adding 100 and never exceeding the total. Unit tests cover the cut, the step and the cap, including an empty list and a count larger than the total.
- [x] The table state keeps a shown count that starts at 100 when the table opens, and returns to 100 when the filter or the sort changes. A unit test checks both resets.
- [x] The table body raises the shown count when it is scrolled within 200 pixels of its end, and does nothing when every row is shown. A unit test of the trigger check covers both.
- [x] Sorting, filtering and the All matching play set read every row, not only the shown rows. A unit test checks that the All matching set has every row when only 100 are shown.
- [x] The old page-cut tests are removed, and the tests that named pages are rewritten for the shown count.
- [x] `node --test` on each of the four table test files, run one at a time, passes; each output goes to a file and its totals are read from that file.
- [x] `npm --prefix extension run check` passes, and its totals are read from the output file.

## Notes

- Read the table modules and their four test files first. The map of 2026-12-12 gives the places: the page cut in the song table module, the page controls and the play buttons in the table bars, the dialog's render and move functions, and the state's page signal.
- Replace the page signal with a shown-count signal in the table state. Keep the sort and filter transitions; they reset the shown count to 100.
- Backdrop: the dialog's root element already covers the viewport. Put a panel element inside it that holds the title bar, the table body and the footer. Put the close handler on the root and check that the click's target is the root itself. Keep Escape handling and the focus return as they are.
- Scroll: attach a scroll listener to the table body element when the table renders. When the body's scrolled distance plus its visible height is within 200 pixels of its full height, raise the shown count by 100 through the next-count helper. Remove the listener when the table closes.
- Labels: keep the count in each label, for example Play selected (3). Use the wording of the acceptance; the old label Play all matching, shuffled becomes Play all matching shuffled.
- Keep Preact calls with h() and no HTML strings; a test in the check enforces that.
- The end-to-end file is task 02. Do not change it. The end-to-end suite may be red after this task, because its table tests still expect the page controls; do not run it here.
- Run the four test files one at a time while you work, and send each run's output to a file in C:\Users\nakorncode\AppData\Local\Temp\claude\s\244596562274\scratchpad. Run the check once at the end in the foreground with a 600000 ms timeout, and send its output to a file too.
- Closing note (lead, after the implementer's report): two fixes were added to the dialog. A backdrop close now needs a mousedown that began on the backdrop, so a drag from the panel does not close the table. A body too short to scroll gets its batches from fillShort, one per turn, because a short list gets no scroll event. Unit tests cover both, plus the short list filling to the total.
- Do not commit. The lead commits.

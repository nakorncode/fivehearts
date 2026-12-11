---
work_item: 20261211-1554-song-datatable
created: 2026-12-11T16:40+07:00
---

# Report: Replace Play by hearts with a sortable song table

## Result

The Play by hearts form is gone. Show songs is now the one entry for songs, and it opens the song table. Clicking a column
header sorts the table by that column, and a second click reverses the order. The table filters by category and by a lowest
and a highest heart count. Play selected and Play all matching play in the table's current sort order. Play all matching,
shuffled plays the same songs in random order.

Not done yet: the sorted column shows no arrow, so only the row order tells the owner the sort; and a filter with Lowest
above Highest shows an empty table with no message. Both are proposals in the review, not started.

## Try it

1. Build the extension from the repository root:

```powershell
npm --prefix extension ci
npm --prefix extension run build
```

2. In Chrome, open `chrome://extensions`, turn on Developer mode, click Load unpacked, and choose the `extension/dist` folder.
3. Open music.youtube.com, click the round logo button, then click Show songs. The table opens on Overall, with Lowest 1 and
   Highest 5, and the songs sorted by Song ascending.
4. Click the Overall header. The rows sort by Overall, lowest first. Click it again to reverse the order.
5. Check two songs, then click Play selected. The queue follows the table's order, not the order you checked them.
6. Click Play all matching, shuffled. Every matching song plays once, in random order.

## Checked

- The menu lists Show songs and no Play by hearts entry, no Back button and no browse panel: ran, the menu unit test, the
  end-to-end tests and the menu screenshot.
- Show songs opens the table with the Overall category, Lowest 1, Highest 5, sorted by Song ascending: ran, the end-to-end
  test "Show songs opens the table on Overall, 1 to 5, sorted by Song ascending".
- A click on a column header sorts the rows by that column, a second click reverses the order, and the header reports its
  sort: ran, the sort unit tests and an end-to-end test.
- Changing the category, Lowest or Highest narrows the rows, returns to page 1 and clears the selection: ran, unit tests.
- Play selected plays the checked songs in the current sort order, and the queue shows them in that order: ran, the
  end-to-end test.
- Play all matching plays every matching song in the current sort order, including songs on other pages: ran, unit test.
- Play all matching, shuffled plays every matching song once, in random order: ran, unit test with a fixed random function,
  and an end-to-end test that checks the set of songs.
- `npm --prefix extension run check` and `npm --prefix extension run e2e` pass: ran, 143 of 143 unit tests and 10 of 10
  end-to-end tests.
- The screenshots of the menu and of the table are viewed: ran, both match the spec.

## Unsure choices

- D4: the table filters by category, Lowest and Highest hearts, and the Between and Exactly tabs are removed. An exact
  match is Lowest equal to Highest. If this is wrong, the owner loses the Exactly tab and needs its own control back.
- D9: the Recently loved sort is removed. Loved dates stay stored, but play no longer uses them. If this is wrong, the sort
  would have to come back as a table column.
- D8 was reworded at close, not chosen again: only the sort lasts while the page is open, and the filter returns to Overall,
  1 to 5 on each open, as D2 already says. This matches the code.

## Undo

Commits of this work item, oldest first: `e552c24`, `3370e20`, `c04dda4`, `0d5d530`, `15f1646`, `9d0d204`, `b3aa06a`,
`cb420d8`, and the close commit. Revert them newest first with `git revert`. The close commit also restores the task files,
and it sets the roadmap row back to in progress.

## Needs you

- Confirm or change D4 and D9. They are listed in `questions.md` beside this report.
- Decide whether to take up the three follow-ups from the review: a note when no song matches, a visible sort arrow on the
  sorted column, and removing the unused loved-date plumbing. None is started.
- `docs/VISION.md` still describes the removed Play by hearts flow in its Browsing paragraph, and its out-of-scope line
  "Table or compact views of the player" now sits against the table. Change it with `loom-setup-vision`.
- Nothing to push: the repository has no remote.

## Lessons

- Task 05's owned paths left out `extension/src/page.ts`, which called the filter's `order` field. Before writing owned
  paths, search the whole repository for each name the task removes.
- The end-to-end tests were written after the behaviour, so no test was seen failing first for the table. The unit tests
  did fail first.

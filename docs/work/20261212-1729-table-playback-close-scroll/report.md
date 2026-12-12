---
work_item: 20261212-1729-table-playback-close-scroll
created: 2026-12-12T17:39:20+07:00
---

# Report: Song table play pairs, outside close, and batch scroll

## Result

The song table now has four play buttons in two pairs. The first pair is Play selected and Play selected shuffled.
The second is Play all matching and Play all matching shuffled. Clicking the dark area around the table closes it,
and Escape and the Close button still work. Rows now load in batches of 100 as you scroll, replacing the Previous and
Next pages. The footer reads "Showing X of Y".

Not done yet: links on song title, artist and album, the All category, the rating hearts in each row, sort arrows,
the Total played and Last played headers, and full mode with album art. Those come in later work items.

## Try it

1. In the extension folder, run `npm ci` and then `npm run build`.
2. Reload the extension from the `dist` folder in `chrome://extensions`.
3. Open music.youtube.com, open the song table, and check the four play buttons in two pairs.
4. Click the dark area outside the table's panel. The table should close. Press Escape to close it as well.

## Checked

- The four play buttons, in order, with their counts: ran, in the table bar unit tests and the end-to-end test of the
  Selected pair.
- The shuffled buttons pass the shuffle mode to playback: ran, in the unit tests.
- A click outside the panel closes the table. A click inside it, and a drag that starts inside and ends outside, do
  not: ran, in the dialog unit tests and the end-to-end test.
- Escape and the Close button still close the table: ran, in the end-to-end tests.
- Rows load in batches of 100, and the footer shows "Showing X of Y": ran, in the unit tests. The end-to-end fixture
  has only two songs, so batch loading is not checked end to end.
- Sorting, filtering and the All matching set use every row, not only the shown ones: ran, in the unit tests.
- `npm --prefix extension run check` passes: ran, 244 passing, 0 failing, with no type errors.
- `npm --prefix extension run e2e` passes: ran, 14 passing, 0 failing. The table screenshot was looked at.

## Unsure choices

- The batch size is 100, the same as the old page size. Source: assistant.
- A short list with no scrollbar fills itself in batches, one batch per turn, because it gets no scroll event. Source:
  assistant.
- The footer keeps the existing "2 songs, 0 selected" line and adds "Showing X of Y" beside it. Source: assistant.
- A close needs the press to start on the dark area. A drag that starts inside the table and ends outside does not
  close it. Source: assistant.

## Needs you

- Check by hand on the live YouTube Music site, with more than 100 songs, that scrolling loads more rows. The local run
  only had two songs.
- Review finding F1 in `review.md` (kept in the history of this item): the table still says "Select all on this page"
  and uses an `allOnPage` name in `table-rows.ts`. The file is not owned by any task. Rename it in a later work item if
  you want.

## Undo

The work went into `master` by fast-forward. To take it back, revert these commits, newest first: the close commit, the
review commit, `41d2f2b` (end-to-end test), `4c94bb8` (table UI), and `4f0598e` (specification).

## Lessons

- The first version of the backdrop close fired on a drag from inside the panel. The review of the diff caught the
  missing press check. The unit test now covers the drag.
- A short list gets no scroll event, so the batch loader must also run after open and after a filter change.

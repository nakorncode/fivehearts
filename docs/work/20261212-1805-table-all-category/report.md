---
work_item: 20261212-1805-table-all-category
created: 2026-12-12T18:09:23+07:00
---

# Report: All as the default category in the song table

## Result

The song table now opens on All. The category list starts with All, and All shows every song that has hearts in any
category within the lowest and highest range. The menu's Show songs opens the table on All, with the range 1 to 5.

Not done yet: the owner has not confirmed three readings (see Unsure choices). The category columns look the same as
before.

## Try it

1. In the extension folder, run `npm ci` and then `npm run build`.
2. Reload the extension from the `dist` folder in `chrome://extensions`.
3. Open the menu, choose Show songs, and check that the Category list shows All first and selected.
4. Change the Category to Overall and back to All. The songs should change as described under Unsure choices.

## Checked

- All is the first option of the Category list and is selected when the table opens: ran, in the table bar unit tests and
  the end-to-end test.
- A song appears under All when any category holds hearts in range, and not when none does: ran, in the row unit tests.
- A category named All still filters by its own name: ran, in the unit tests.
- Loved dates under All come from Overall: ran, in the row unit tests.
- Sorting and filtering by a category column are unchanged: ran, in the existing tests, with no change to their expected
  values.
- `npm --prefix extension run check` passes: ran, 260 passing, 0 failing.
- `npm --prefix extension run e2e` passes: ran, 15 passing, 0 failing. The table screenshot was looked at, and it shows
  All selected.

## Unsure choices

- Under All, a song counts when at least one category holds hearts in range. This is the reading I chose for "All", and
  the owner has not confirmed it. Source: assistant, proposed.
- Under All, the loved dates and the play order use the Overall category, because one song has one loved date per
  category. Source: assistant, proposed.
- The category columns still show their filled hearts, as before. The owner's words "shows the heart count completely"
  may mean something else, such as showing empty hearts as well. Source: assistant, proposed; the owner should confirm
  this part.
- The end-to-end test that opens the table was renamed to "on All", because its expectations changed. Source: assistant.

## Needs you

- Confirm or change the three proposed readings above. In particular, say what "the heart count completely" should look
  like in the category columns.
- Accepted debt: under All, a rating stored under a category that no longer exists in the list is ignored.

## Undo

The work is merged into `master` by fast-forward. To take it back, revert these commits, newest first: the close commit,
the review commit, `49a1cfa` (opener and end-to-end), `3c770a2` (rows and bar), and the specification commit `cd35678`.

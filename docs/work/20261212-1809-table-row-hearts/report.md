---
work_item: 20261212-1809-table-row-hearts
created: 2026-12-12T18:14:39+07:00
---

# Report: Set a song's hearts on its row in the song table

## Result

Each category column in the song table now shows five heart buttons. Filled hearts show the count, and outlined hearts
show the rest. Clicking button n sets that category's hearts to n, and clicking the current count clears them. A rating
made in the table saves the same way as a button on the page, and it does not change the menu's active category. The row
stays in the table after a rating, with its hearts updated in place.

Not done yet: the owner has not confirmed the look of the hearts, which changed from filled text to buttons (see Needs
you).

## Try it

1. In the extension folder, run `npm ci` and then `npm run build`.
2. Reload the extension from the `dist` folder in `chrome://extensions`.
3. Open the menu, choose Show songs, and click a heart in a category column of a row.
4. Click the same heart again. The category should clear to zero. The menu's active category should not have changed.

## Checked

- Each category cell holds five buttons, filled for the count and outlined for the rest: ran, in the row unit tests.
- A click sets the category to n, and a click on the current count sets it to 0: ran, in the row and dialog unit tests.
  The end-to-end test rates Sparkle to 3, checks the saved value, and sets it back to 4.
- A rating keeps its row, with its hearts updated in place: ran, in the dialog unit tests.
- A rating in the table saves the same way as a page button, and the active category is unchanged: ran, in the end-to-end
  test.
- The button labels follow the spec, and an untitled row uses its video id in the label: ran, in the row unit tests.
- `npm --prefix extension run check` passes: ran, 265 passing, 0 failing, with no type errors.
- `npm --prefix extension run e2e` passes: ran, 16 passing, 0 failing. The table screenshot was looked at.

## Unsure choices

- The hearts now show as five buttons, filled and outlined. The category columns used to show filled hearts only, which
  R49 kept. Source: assistant, proposed. The owner must choose between the two looks.
- A rated row stays in the table, even when the rating takes it out of the filter, until the filter changes or the table
  opens again. Source: assistant, proposed.
- A rating in the table uses the same save and loved-date rule as the page's buttons. Source: assistant.

## Needs you

- Choose the look of the hearts: five buttons (as built), or filled text as before. The two cannot both stay.
- Choose whether a rated row should stay in the table, or leave it at once when it no longer matches the filter.
- Accepted debt: the wording of the button labels in the spec does not mention the video-id fallback. The code uses the
  video id for an untitled row.

## Undo

The work is merged into `master` by fast-forward. To take it back, revert these commits, newest first: the close commit,
the review commit, `000beea` (test fix), `a03b50c` (page wiring and end-to-end), `a425731` (heart buttons), and the
specification commit `bedce7c`.

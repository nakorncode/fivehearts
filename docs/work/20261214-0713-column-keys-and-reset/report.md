---
work_item: 20261214-0713-column-keys-and-reset
created: 2026-12-14T07:20+07:00
---

# Report: Keep category columns apart from song columns, and delete the device settings on reset

## Result

A category can now have any name, including loved, changed, plays, title, artist, album or lastPlayed. Its column in the song table shows its own hearts, sorts by them, and rates its own category, instead of clashing with the song column of the same name. "Delete everything" in the settings now also deletes the category icons and the column choice on this device, so an old icon no longer comes back when a category with the same name is made again. The confirm text says both things will be deleted. Nothing stored changes for existing libraries. Nothing is left undone in this work item.

## Try it

1. Build the extension with `npm --prefix extension run build`, then load `extension/dist` as an unpacked extension in Chrome or Edge, as before.
2. Open the menu and create a category named `loved`. Open the song table. The column headed `loved` should show five hearts, not dates, and clicking a heart should set that category's hearts only.
3. Click the `loved` heart header to sort. The songs with the most `loved` hearts should move to the top or the bottom, as the arrow shows.
4. Choose a non-default icon for a category in the menu. Open settings, choose "Reset everything", and type `delete everything`. The confirm text should mention the category icon and the column choice.
5. After the reset, create a category with the old name again. Its hearts should be the default heart, not the old icon, and every column should be shown.

## Checked

- `categoryColumnKey("loved")` is `category:loved`, and `categoryNameOf` gives `loved` back; `categoryNameOf("loved")` is `null`: ran, `table-columns.test.ts` passed in the check.
- A category named like a song column shows its own hearts, sorts by them, and calls `rate` with its name: ran, `songtable.test.ts`, `table-rows.test.ts` and `table-dialog.test.ts` passed in the check.
- The song columns still sort and show as before: ran, the existing `songtable.test.ts` and `table-state.test.ts` pass after their key updates.
- `DEVICE_KEYS` is the library, category, details, plays, icon and column keys in that order, and `clearDevice` removes all six: ran, `reset.test.ts` passed.
- The reset text names the icons and the column choice: ran, `page.test.ts` passed.
- After a reset the page draws the default heart for every category and shows every column, with no reload: ran, `page.test.ts` passed.
- `npm --prefix extension run check` passes, and `npm --prefix extension run e2e` passes: ran, check 374 pass and e2e 18 of 18 at the final commit. The table screenshot in `extension/e2e/screenshots/table.png` shows the category headers `Overall` and `slow` with their hearts.

## Unsure choices

None were less than 75 percent sure. Two choices are for information only:

- Category sort keys use the prefix `category:`, not a rule that forbids song-column names. A name such as `loved` is now allowed. If the owner later wants a naming rule, it is a separate change.
- The reset clears the page's icon map at once. A table that is open when a reset runs would keep its column choice until it is opened again. The review found that a reset cannot run while the table is open, because the table covers the page.

## Undo

The work is commits `69028ac` (spec), `4ad4fb1` (the category key fix) and `bd02f9a` (the reset fix), then the close commit. Nothing was pushed. To take it back before a push, reset `master` to `a5e254b`. After a push, run `git revert` on the commits in reverse order.

## Needs you

- Nothing is labelled person in the checked items.
- Push when you are ready. `master` is ahead of `origin/master` by the commits of the earlier work item and this one. The push command is in the chat reply, not run here.

## Lessons

- The implementer for the reset task did not tick its own acceptance items or set its status, so the lead did it. Say in the task file who ticks.
- The review file listed items it had examined and found fine as minor findings. The review template should list only real findings.

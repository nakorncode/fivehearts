---
work_item: 20261214-0634-ui-polish
created: 2026-12-14T07:06+07:00
---

# Report: Polish the song table, the floating group and the player-bar hearts

## Result

The song table now shows when a song was first loved and when its hearts last changed, both sortable. A Columns menu hides or shows columns, and the choice stays on this device. Each category has one of six icons (heart, bolt, bookmark, moon, note, leaf), in outline and solid forms. The solid form shows the active hearts, and the category icon is the one in the round button. The floating group no longer repeats five hearts, and it sits above the player bar when the bar shows. The five hearts for the playing song now sit beside YouTube Music's like and dislike buttons. Clicking a level that a song already has asks in a browser confirm before clearing it. Buttons, selects and checkboxes in the extension no longer look like browser defaults.

Not done yet: the player-bar hearts are checked only on a local fixture. The live YouTube Music markup has not been checked. Two known issues are open, listed under Needs you.

## Try it

1. Build the extension: `npm --prefix extension run build`. Then load `extension/dist` as an unpacked extension in Chrome or Edge.
2. Open music.youtube.com and play a song. Five hearts should appear beside the like and dislike buttons. The filled hearts show the song's level in the active category.
3. Look at the round button at the bottom right. It shows the active category's icon, and its name sits beside it. With the player bar showing, the group sits above the bar.
4. Open the menu, then the song table. Two columns, Date loved and Last changed, show a date and time. Click either header to sort. The Columns button hides or shows columns.
5. In the menu, press the Icon button on a category and choose another icon. The round button, the category row and the hearts change to that icon.
6. Click the heart level a song already has. A browser confirm asks before the hearts are cleared. Cancel keeps them.

## Checked

- Spec: the song table shows Date loved and Last changed, both sort, undated songs last: ran, songtable and table-dialog tests, and the e2e run.
- Spec: clicking the current level asks first; cancel keeps the hearts and both dates: ran, page and table-dialog tests. Review fix F1 is in commit d3507cd.
- Spec: a Columns menu hides and shows each column except Song; the choice is kept on this device and is absent from the export: ran, table-columns, table-dialog and library tests.
- Spec: an icon change reaches the chip, the menu row and the heart buttons; rename keeps it and delete drops it: ran, icons, menu-panel and page tests.
- Spec: the floating group has no hearts; its bottom offset is 16 px, or the bar's height plus 16 px: ran, menu and page tests (the arithmetic only).
- Spec: five hearts sit in the player bar beside like and dislike, and set the song's hearts: ran on a local fixture (e2e and hearts-control tests). Person: the live YouTube Music markup must be checked by the owner.
- Spec: no button, select or checkbox keeps browser default styling: ran, style test.
- Spec: check and e2e pass, with screenshots looked at: ran, check 364 of 364, e2e 18 of 18. Screenshots checked: hearts.png, table.png, menu.png.

## Unsure choices

- The category icon and the column choice are kept on this device only. Another device shows the default heart and all columns until they are set there. If the owner wants them synced, the synced file grows and the sync quota is small.
- The round button shows the category icon in place of the old "♥5" count. If the owner wants the count back, it is a one-line change in the menu.
- All in the song table shows the Overall dates for both date columns, as the table's loved dates already did. A song hearted only in another category shows no date under All.

## Undo

The work is twelve commits: the spec commit 9da6362, eleven commits after it up to d3507cd, and then the close commit. Nothing was pushed. To take the work back, revert them in reverse order, or reset master to 222dc36 if nobody else has pulled.

## Needs you

- Check the player-bar hearts on the live music.youtube.com page by hand. The selectors `ytmusic-like-button-renderer` and `ytmusic-dislike-button-renderer` come from the markup as the fixture assumes it. If YouTube Music has changed them, the hearts will not appear.
- Decide the category-name collision (review finding F2). A category named loved, changed, plays, title, artist, album or lastPlayed shares a key with the column of that name, so its column shows the wrong content. Two options: refuse those names when a category is created or renamed, or key the category sort as `category:<name>`.
- Decide the reset gap (review finding F3). "Delete everything" does not clear the icon and column keys, so an old icon can return when a category of the same name is created again. Adding both keys to the reset in `reset.ts` fixes it.
- The player-bar hearts' label has no song name, unlike the row hearts (review finding F4). This is accepted debt.
- Nothing was pushed. Publishing needs a push and a pull request, which the owner runs when ready.

## Lessons

- The spec's `Date.now()` for the dates was in milliseconds, while the library stores seconds. Check units against the stored type when a spec names a value.
- Several shared files were changed by more than one task. Tasks that share a file should say which part each one owns.

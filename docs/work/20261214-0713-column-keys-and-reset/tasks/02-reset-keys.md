---
id: 02
status: done
blocked_by: [01]
owns: [extension/src/reset.ts, extension/src/page.ts, extension/test/reset.test.ts, extension/test/page.test.ts, extension/README.md]
---

# Delete the icon and column keys on reset, and say so in the confirm text

## Goal

"Delete everything" removes this device's category icons and column choice too, the confirm text says so, and the
page forgets the icons at once.

## Acceptance

- [x] `DEVICE_KEYS` is exactly the library, category, details, plays, icon and column keys, in that order. Test: `reset.test.ts`.
- [x] `clearDevice` removes all six keys from a storage that holds them. Test: `reset.test.ts`.
- [x] The confirm text in `resetEverything` reads: `This deletes every rating, category, song detail, date, category icon and column choice on this device. It cannot be undone.` Test: `page.test.ts`.
- [x] After a confirmed reset the page draws the default heart for every category and shows every column, with no reload. Test: `page.test.ts`.
- [x] `extension/README.md` names the kept and deleted data only if it lists them; otherwise it is not changed.

## Notes

- `reset.ts`: import `ICONS_KEY` from `./icons.ts` and `COLUMNS_KEY` from `./table-columns.ts`, and append them to `DEVICE_KEYS`
  after `PLAYS_KEY`. Update the comment above `DEVICE_KEYS` from "four keys" to "six keys".
- `page.ts` `resetEverything` (around line 247): after `clearDevice`, set the page's icon map to `{}` through its
  setter (the one `setIcons` calls, without writing storage again). Check that the table reads the hidden column list
  from storage when it draws, so a reset takes effect there too; if it caches it, reset the cache in the same way.
- Keep the existing reset behaviour for the blocked-storage path: when `clearDevice` throws, the status is `RESET_BLOCKED`
  and nothing else changes.
- Tests first, one file at a time: `node --test test/reset.test.ts`, then `test/page.test.ts`.
- Do not write HTML strings. Do not change other files.

## Result

- Changed: `extension/src/reset.ts` (DEVICE_KEYS gains ICONS_KEY and COLUMNS_KEY, comment says six keys),
  `extension/src/page.ts` (confirm text names the icons and column choice; resetEverything sets `state.icons = {}`
  after clearDevice), `extension/test/reset.test.ts`, `extension/test/page.test.ts`.
- `extension/README.md` not changed: it does not list what the reset deletes.
- `reset.test.ts`: 17 tests, 17 pass, 0 fail.
- `page.test.ts`: 10 tests, 10 pass, 0 fail.
- `npm --prefix extension run check`: exit 0, 374 pass, 0 fail.
- The table reads the column choice on each open (`readHidden` in table-dialog.ts), not on each draw, so a reset
  takes effect on the next open of the table; the test checks this.

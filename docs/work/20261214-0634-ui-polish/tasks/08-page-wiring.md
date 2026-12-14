---
id: 08
status: done
blocked_by: [02, 05, 06, 07]
owns: [extension/src/page.ts, extension/test/page.test.ts, extension/e2e/extension.test.ts, extension/README.md]
---

# Wire the new parts into the page, then update the e2e test and the README

## Goal

The page keeps dates, confirms a clear, places the player-bar hearts, sets the group's offset, keeps icons on
this device, and the e2e test and README describe what the page now does.

## Acceptance

- [x] Clicking a song's current level asks `window.confirm(clearMessage(title, category))`. Cancel keeps the hearts
  and both dates; confirm clears them. Test in `page.test.ts`.
- [x] Setting hearts passes `Date.now()` as `when`; a first set also sets `loved`, as it does today.
- [x] Icons: a change through the menu is saved with `saveIcons` under `ICONS_KEY`; a rename calls `renameIcon`;
  a delete calls `dropIcon`; the export file has no icon key.
- [x] The group root gets `--fh-bottom` from `groupBottom(barHeight)`; `barHeight` is `0` when there is no player bar.
- [x] No `[data-hearts]` button exists inside `#fivehearts-hearts`. The player bar has five buttons after the dislike
  renderer whose levels match the playing song.
- [x] The e2e fixture has a player bar with like and dislike renderers. The e2e test checks the player-bar hearts,
  the empty floating group, the rows and the table, and writes `hearts.png`, `menu.png` and `table.png`.
- [x] `extension/README.md` lists `style.ts`, `icons.ts`, `table-columns.ts` and `hearts-control.ts`, and describes the
  floating group without hearts.
- [x] `npm --prefix extension run check` passes, and `npm --prefix extension run e2e` passes.

## Notes

- `rate(songId, level, title, category)` in `page.ts` is the one place that decides the clear. Compute
  `current = getHearts`, `next = nextHearts(current, level)`. When `next === 0 && current > 0`, call
  `window.confirm(clearMessage(title, category))`; on cancel return. Then call `setHearts(..., next, Date.now())`
  and set or clear `loved` as the current code does. Read the current `rate` and its callers (page.ts around lines 160-180).
- Title: list rows use `listTitle(el)`; the player bar uses the text of `ytmusic-player-bar .title`, trimmed.
- The list rows, the queue rows and the table host all call `rate`. The table host's `icons` returns the icon map.
- Remove `draw(menu.current, …)` and `appendButtons(menu.current, …)`. Use `mountBarHearts` and `drawHearts` from
  `hearts-control.ts` for the player bar, and `drawHearts` for the row controls. Each row control gets `UI_CLASS`
  from `style.ts`; inject one stylesheet for the rows (`BASE_CSS` plus `CONTROL_CSS`) once, with the id
  `fivehearts-row-style`.
- Icon store: read with `loadIcons(localStorage)` and `saveIcons`, both inside try blocks. `host.setIcon` calls
  `withIcon`, saves, and refreshes. Rename and delete update the map and save it.
- Task 06 already removed the group's five hearts, renamed `current` to `root`, and set `--fh-bottom` from the
  player bar in `refreshAll`. Keep those; do not redo them.
- Update the e2e fixture for the player bar and the removed floating hearts. Keep the other e2e checks, adapting
  only what changed. Do not change the screenshot names.
- Tests first, one file at a time: `node --test test/page.test.ts`. Then run the e2e file once with
  `npm --prefix extension run e2e`; the lead runs the check, not this task.
- Do not write HTML strings. Do not change other files.

## Result

- Unit: `test/page.test.ts` 9 of 9 pass.
- E2E: `npm --prefix extension run e2e`, 18 of 18 pass. Screenshots written: hearts.png, menu.png, songs.png, table.png,
  notice.png, settings.png, plays.png.
- Check: `npm --prefix extension run check` fails on one test outside this task's files: `choosing a category changes
  the hearts shown on the page` (`test/categories.test.ts:97`) reads the row hearts as text (`'♥♥♡♡♡'`). The rows now draw
  their hearts as icons with `drawHearts`, as this task asks, so that test needs a change in a file this task does not own.
- Deviation: `rate` passes seconds since 1970 (`Math.floor(Date.now() / 1000)`) to `setHearts`, not `Date.now()`, because
  the `changed` dates are in seconds (spec D3 and the `Library` type).
- Lead: the date unit is seconds (`Math.floor(Date.now() / 1000)`), as the library stores; the spec's `Date.now()` text was a slip. Fixes made by the lead after this task: `categories.test.ts` reads the solid icon instead of text; `BASE_CSS` colours solid icon paths in the heart accent; the row buttons take the five-heart size; the table's primary button and the picked category name are not in the accent. The check at this commit: 363 tests pass, 0 fail; e2e: 18 of 18 pass.

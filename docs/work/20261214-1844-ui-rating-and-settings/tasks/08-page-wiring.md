---
id: 08
status: done
blocked_by: [02, 05, 06, 07]
owns: [extension/src/page.ts, extension/test/page.test.ts, extension/src/menu.ts, extension/src/menu-panel.ts, extension/test/menu.test.ts, extension/test/menu-panel.test.ts, extension/test/categories.test.ts]
---

# Page wiring: no row controls on the home page, the bar height for the table, the confirm setting, and its checkbox

## Goal

The page uses the new pieces. It adds no row controls on the home page, and it removes those already there. It sets
`--fh-bar` from the player bar's height. Clearing a heart asks only when the setting says so. Settings has the checkbox.
A reset reloads the setting.

## Acceptance

- [x] On the home page (`location.pathname === "/"`) no song row gets a rating group, and any already added are removed. On other pages, rows get one. Test: `page.test.ts`.
- [x] Every row rating group carries the class `fh-rating` as well as `fivehearts-row`. Test: `page.test.ts`.
- [x] `placeGroup` also sets `--fh-bar` on `document.documentElement` to the player bar's height in pixels, or `0px` when there is no bar. The value is set again on window resize. Test: `page.test.ts`.
- [x] `rate()` asks with `window.confirm` only when `state.settings.askBeforeClear` is `true` and the click clears a song's hearts. When it is `false`, the click clears at once with no confirm. Test: `page.test.ts`.
- [x] The Settings view has a checkbox labelled "Ask before clearing a song's hearts", with the class `fivehearts-ask-clear`. It shows the current setting, and a change saves it with `saveSettings`. Test: `page.test.ts`.
- [x] "Reset everything" reloads the setting after it clears the device keys, so the setting returns to on. Test: `page.test.ts`.
- [x] The existing menu and page tests keep passing, except those whose page URL must now be a playlist path (see Notes). Test: `page.test.ts`.

## Notes

- Read the current code first: `addRowControl` and `syncListElement` (about lines 413 to 446), `placeGroup` (about lines 469 to 472), `rate()` (about lines 205 to 210), `resetEverything` (about lines 247 to 275), and the state set-up (about lines 105 to 155, where `readIcons` is used). `menu.ts` defines `MenuHost`, and `menu-panel.ts` builds the settings view (about lines 158 to 200).
- Settings state: at start, `state.settings = loadSettings(store)`, using the same storage object the icons use. Keep it in `state`, the same way icons are kept.
- Home rule: a helper `isHomePage()` returns `location.pathname === "/"`. In `syncListElement`, when it is the home page, remove every `.fivehearts-row` under the list elements and add none. Do this on each refresh, so a move from another page to home removes the old ones.
- Add `RATING_CLASS` from `./hearts-control.ts` to the row control's class list.
- Bar height: in `placeGroup`, compute `const barHeight = bar?.offsetHeight ?? 0`, set `--fh-bar` to `${barHeight}px` on `document.documentElement`, and keep the existing group offset. Add one `window.addEventListener("resize", placeGroup)` in the start-up code.
- `rate()`: the current code calls `window.confirm(clearMessage(...))` when the next level is 0 and the current level is above 0. Wrap that call so it runs only when `state.settings.askBeforeClear` is `true`. When the setting is off, go on to the clear.
- `MenuHost` in `menu.ts` gains `settings: () => Settings` and `setAskBeforeClear: (value: boolean) => void`. `page.ts` provides them: `setAskBeforeClear` builds the next settings with `withAskBeforeClear`, saves with `saveSettings`, and sets `state.settings`.
- `menu-panel.ts`: in the settings view, add a `label` with a checkbox of class `fivehearts-ask-clear`, checked from `host.settings().askBeforeClear`, whose `change` event calls `host.setAskBeforeClear(input.checked)`. Keep the existing buttons and their classes unchanged.
- `resetEverything`: after `clearDevice`, set `state.settings = loadSettings(store)`.
- The page test uses the URL `https://music.youtube.com/`, which is the home page. Tests that expect row controls must load a playlist URL such as `https://music.youtube.com/playlist?list=PL1`. Add one home-page test that checks there are no rating groups on rows.
- Tests first: add the cases to `test/page.test.ts`. Run `node --test test/page.test.ts` from `extension/`, to a file in the scratchpad, and read the totals. Then `node --test test/menu.test.ts` and `node --test test/menu-panel.test.ts` to confirm nothing broke, output to a file too.
- At the end run `npm --prefix extension run check` in the foreground with a 600000 ms timeout, output to a file in the scratchpad. It must pass.
- Do not write HTML strings; use the `h` helper as the file already does. Do not change any other file. Do not change this task's status or ticks.

## Result
- `test/menu.test.ts`, `test/menu-panel.test.ts` and `test/categories.test.ts` were added to `owns` during the run (see Result). Their tests break by the design of this task.

## Result

Done. The implementer wrote the source and `test/page.test.ts`, then stopped on two test files it was not allowed to edit. The lead widened `owns` and finished the test updates.

- `npm --prefix extension run check`: 434 tests, 434 pass, 0 fail (exit 0).
- `test/page.test.ts`: 16 of 16 pass. The six new cases were written first and failed before the source change.
- `test/menu.test.ts`: 14 of 14 pass. Its host gained `settings` and `setAskBeforeClear`, because `menu.ts` reads `host.settings()` on every refresh.
- `test/menu-panel.test.ts`: 21 of 21 pass. The Settings view order gained the checkbox `label`; the panel helper gained `askBeforeClear` and `onAskBeforeClear`.
- `test/categories.test.ts`: 9 of 9 pass. Its page URL is now `https://music.youtube.com/playlist?list=PL1`, because the home page gets no rating groups.

Ownership: `test/menu.test.ts` was task 01's before, and task 01 is `done`, so no open task overlaps these files. No other file changed outside `owns`.

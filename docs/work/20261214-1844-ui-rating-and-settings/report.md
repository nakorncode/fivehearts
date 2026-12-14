---
work_item: 20261214-1844-ui-rating-and-settings
created: 2026-12-14T19:28+07:00
---

# Report: Smaller rating controls, more icons, and settings for hearts and columns

## Result

The five-heart controls are now small and sit side by side: 22 px in song rows and the song table, and 28 px on the player bar, with no gap between the hearts. Song rows on the home page no longer get the five hearts. Playlists and other pages keep them, and the player queue keeps its hearts everywhere.

The menu has fifteen icon choices, up from six. Each has an outline form and a solid form, and the solid note now fills its stems and beam too.

In the song table, clicking a song's title plays that song. The table stops above the player bar, so the bar stays usable. The Columns menu has a grip handle to reorder columns by drag or with the arrow keys, and Song always stays first. The column order is kept on this device.

Settings has a new checkbox, "Ask before clearing a song's hearts", on by default. With it off, a click on a song's current heart level clears it at once. The column order and this setting are device-only: they are not in the exported file, "Reset everything" deletes them, and the setting goes back to on.

Not done: a title click plays only that one song (see Unsure choices). A change to the settings made in another browser tab is not picked up until the page reloads. A column drag may land one place early. The saved order stays valid, but a person should try the drag.

## Try it

1. Build the extension from the repository root:

```powershell
npm --prefix extension run build
```

2. In Chrome or Edge, open the extensions page, turn on Developer mode, choose Load unpacked, and pick the `extension/dist` folder. If it is already loaded, reload it.
3. Open a playlist on music.youtube.com. Each song row shows five small hearts. The player bar's five hearts sit beside the dislike button, larger and in one row.
4. Open the home page. Song rows show no hearts.
5. Open the fivehearts menu, then Settings. The checkbox "Ask before clearing a song's hearts" is on. Untick it, then click the current heart level of a song: it clears with no prompt. Tick it again to bring the prompt back.
6. Open the song table with Show songs and click a song title: that song plays. The table ends above the player bar.
7. Open Columns. Drag the grip beside a column name up or down, or focus a grip and press ArrowUp or ArrowDown. The table draws in that order, with Song first.

## Checked

- Five-heart controls side by side, no gap, 22 px and 28 px: ran, in `hearts-control.test.ts`, `table-rows.test.ts` and `table-dialog.test.ts`, and the screenshot `hearts.png`. The pixel sizes were read from the CSS.
- Home page adds no row controls, a playlist does: ran, in `page.test.ts` and the e2e check for the home page. The real home page on the live site: person.
- Fifteen presets, each with an outline and a solid form: ran, in `icons.test.ts` and `menu-panel.test.ts`.
- Solid note fills its heads, stems and beam: ran for the shapes, in `icons.test.ts`. How it looks in the menu: person.
- Clicking a song's title plays that song: ran, in `table-rows.test.ts`, `table-dialog.test.ts` and the e2e check for the title click.
- Overlay stops at the top of the player bar: ran, in the e2e check that uses a 72 px fixture bar. The real bar's height on the live site: person.
- Columns grip, arrow keys, saved order, Song first: ran, in `table-columns.test.ts` and `table-dialog.test.ts`. How the drag feels: person.
- Settings checkbox on by default, and off clears at once: ran, in `settings.test.ts`, `page.test.ts` and the e2e checks for the confirm setting.
- Reset deletes the column order and settings, and the setting returns to on: ran, in `reset.test.ts` and `page.test.ts`.
- `npm --prefix extension run check` and `npm --prefix extension run e2e` pass, screenshots looked at: ran. Check 435 of 435, e2e 22 of 22. The screenshots `hearts.png`, `table.png`, `settings.png` and `menu.png` were looked at.

## Unsure choices

- D2, the home page only: song rows on the home page (path `/`) get no five-heart group, and every other page keeps them, playlists included. The owner may have meant every page. If so, the change is one condition in `page.ts`, and playlists would lose their hearts too.
- D6, a title click plays only that song: the rest of the table is not queued. If the owner wanted the whole shown list to play from that song, the change is in the title handler in `table-dialog.ts`. The Play buttons already queue lists.

## Undo

Revert all the work item's commits in one step, then commit the revert:

```powershell
git revert --no-commit e64f02c..HEAD
git commit -m "revert: 20261214-1844-ui-rating-and-settings"
```

## Needs you

- Open the live music.youtube.com with the extension loaded, and check by hand: the home page shows no five-heart groups, a playlist shows them, the player bar's hearts are larger and in one row, the song table stops above the real bar, and the Settings checkbox works. The live page's markup and bar height were not checked here; the e2e suite uses a fixture.
- Try the Columns drag, and say whether it lands one place early.
- Decide D2 and D6 (see questions.md).
- Pushing is not done. The commits publish with this command, once you choose to:

```powershell
git push origin master
```

## Lessons

- The spec gave task 08 a set of tests that its own change breaks, and the task had to stop and widen its owned paths. List the tests a behaviour change breaks when the spec is written.
- The spec notes said "list element" where decision D2 meant "song row", so the player queue lost its hearts until review. Write rules with the element names the code uses.

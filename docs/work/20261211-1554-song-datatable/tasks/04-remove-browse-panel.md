---
id: 04
status: done
blocked_by: [03]
owns: [extension/src/menu.ts, extension/test/menu.test.ts, extension/src/page.ts, extension/test/page.test.ts, extension/e2e/extension.test.ts]
---

# Remove the Play by hearts panel

## Goal

The menu keeps only Show songs, which opens the table with no filter from the menu. The browse panel and its own host
members are gone, and the end-to-end test of the form is removed. The category list and the chip keep working.

## Acceptance

- [x] Tests are written first where they check behaviour: the menu has a Show songs entry and no Play by hearts entry, no
      Back button and no browse panel; Show songs calls the host with no filter.
- [x] The menu code no longer builds the browse panel, its controls, its CSS rules, or its Play by hearts button.
- [x] The host object no longer has `count` or `play` for the menu, and page.ts no longer passes them. `categories` and
      `active` stay, because the category list and the chip use them. `showSongs` takes no argument.
- [x] The end-to-end test "Play by hearts fetches the rated songs..." is removed. The test "the song table lists the chosen
      songs..." opens the menu and clicks Show songs, and rates the song it needs in Overall first.
- [x] `npm --prefix extension run check` passes, and `npm --prefix extension run e2e` passes.
- [x] The menu screenshot is viewed: it shows Show songs and no Play by hearts.

## Notes

- Search `extension/src` and `extension/test` for each member before removing it, and record what you found in the notes.
  Known so far: `count` and `play` are used only by the browse panel in menu.ts and by page.ts; `categories` and `active`
  are used by the category list and the chip, so they stay.
- Remove from `extension/src/menu.ts`: the browse page (its class is `fivehearts-browse`), its back button, the category,
  mode, bounds, exact, sort, count, play and result controls, the functions that fill and read them, and the button that
  opens them. Keep the logo, the categories list, create, rename, delete, export, import, sync, the chip, and Show songs.
- Remove the browse CSS rules that only those controls use.
- In `extension/src/page.ts`: drop the `count` and `play` host members and any code only they used. `showSongs` opens the
  dialog with no argument. Keep `categories` and `active`.
- The `order` field of `TableFilter` is not removed here. Task 05 removes it with the test that uses it. The menu may
  keep sending an `order` value until then.
- In `extension/test/menu.test.ts` and `extension/test/page.test.ts`: remove the tests of the browse panel, the Back
  button and the browse reopening. Keep the tests of the rest of the menu.
- In `extension/e2e/extension.test.ts`: remove the Play by hearts test. The only place that rates "前前前世" in Overall is
  that test, and the song table test expects two rows. Move that rating into the song table test: click Overall, rate
  2 hearts on the song, then open the menu and click Show songs.
- Run each test file alone while working. Send each run's output to a file in the scratchpad and read the totals from the
  file. The end-to-end run and the check run each go once at the end, in the foreground, with their output in files.
- Searched `extension/src` and `extension/test` before removing: `count` and `play` were used only by the browse panel in menu.ts, by page.ts, and by the menu test stub; `selectSongs` in page.ts was used only by them, and library.ts and play.ts keep their exports (play.test.ts still uses `selectSongs` and `ORDERS`).
- Ran: menu.test.ts failed 2 of 4 before the change (Play by hearts button still present; Show songs got one argument), then 4 of 4 after; page.test.ts 2 of 2; check 143 of 143; e2e 5 of 5. The menu screenshot shows Show songs, Categories, Create, Export, Import, Sync, and no Play by hearts. `e2e/screenshots/browse.png` is stale from an earlier run (gitignored).

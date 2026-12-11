---
id: 04
status: open
blocked_by: [03]
owns: [extension/src/menu.ts, extension/test/menu.test.ts, extension/src/page.ts, extension/test/page.test.ts, extension/src/table-dialog.ts, extension/e2e/extension.test.ts]
---

# Remove the Play by hearts panel

## Goal

The menu keeps only Show songs, which opens the table with no filter from the menu. The browse panel and its host
members are gone, and the end-to-end test of the form is removed.

## Acceptance

- [ ] Tests are written first where they check behaviour: the menu has a Show songs entry and no Play by hearts entry, no
      Back button and no browse panel; Show songs calls the host with no filter.
- [ ] The menu code no longer builds the browse panel, its controls, its CSS rules, or its Play by hearts button.
- [ ] The host object no longer has `count`, `play`, `categories` or `active` for the menu, and page.ts no longer passes
      them. `showSongs` takes no argument.
- [ ] The `order` field is removed from `TableFilter` in the table dialog, and nothing reads it.
- [ ] The end-to-end test "Play by hearts fetches the rated songs..." is removed. The test "the song table lists the chosen
      songs..." opens the menu and clicks Show songs, with no browse step first.
- [ ] `npm --prefix extension run check` passes, and `npm --prefix extension run e2e` passes.
- [ ] The menu screenshot is viewed: it shows Show songs and no Play by hearts.

## Notes

- Remove from `extension/src/menu.ts`: the browse page (its class is `fivehearts-browse`), its back button, the category,
  mode, bounds, exact, sort, count, play and result controls, the functions that fill and read them, and the button that
  opens them. Keep the logo, the categories list, create, rename, delete, export, import, sync, the chip, and Show songs.
- Remove the browse CSS rules that only those controls use.
- In `extension/src/page.ts`: drop the browse members of the host object (`count`, `play`, `categories`, `active`) and any
  code only they used. `showSongs` opens the dialog with no argument.
- In `extension/src/table-dialog.ts`: remove `order` from `TableFilter`. Keep the rest.
- In `extension/test/menu.test.ts` and `extension/test/page.test.ts`: remove the tests of the browse panel, the Back
  button and the browse reopening. Keep the tests of the rest of the menu.
- In `extension/e2e/extension.test.ts`: remove the Play by hearts test. Its helper is not needed by the rest. Update the
  song table test so that it starts from the menu's Show songs entry.
- Check first that nothing else reads the removed members: search `extension/src` and `extension/test` before deleting.
- Run each test file alone while working. Send each run's output to a file in the scratchpad and read the totals from the
  file. The end-to-end run and the check run each go once at the end, in the foreground, with their output in files.

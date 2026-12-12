---
work_item: 20261212-0954-menu-async-render
created: 2026-12-12T10:01+07:00
---

# Report: Let the menu draw asynchronously, and wait in the tests

## Result

The menu now draws its two parts once, when it is created. After that, its signals redraw them, so a change is drawn one time instead of twice. The two menu test files now wait one turn after a change before they read the page, as the song table tests already do. No change of behaviour or look was intended. The end-to-end run passes, and the menu screenshot shows the menu as expected; I did not compare it with an older screenshot. Nothing in this item is left undone.

## Try it

1. Open a terminal in the repository folder and run `npm --prefix extension run check`. Expect every test to pass: 186 of 186.
2. Run `npm --prefix extension run e2e`. Expect 10 of 10 to pass. It needs `npx playwright install chromium` once, as AGENTS.md says.
3. Open `extension/e2e/screenshots/menu.png`. Expect the logo menu with Show songs, the Categories list with Overall and the active category, `+ Create category`, Export ratings, Import ratings and the Sync with browser account checkbox.

## Checked

- After creation, the menu's framework trees are redrawn only by the signals; no later call draws them by hand.: read, `extension/src/menu.ts` has no synchronous draw, and its two render calls sit at creation.
- The menu and categories tests wait one turn before they read the DOM after a change, and no assertion is changed.: read, the test diff only adds waits, `async` and `await`.
- The check passes: `npm --prefix extension run check` exits 0 with every test passing.: ran, 186 of 186 tests passed, read from the output file.
- The end-to-end tests pass, and the menu screenshot is viewed.: ran, 10 of 10 end-to-end tests passed in the run after the code change, read from its output file; the lead viewed `extension/e2e/screenshots/menu.png`.

## Unsure choices

None. The three decisions came from the owner's roadmap row and from reading the menu, the page and the tests.

## Undo

Revert the commits of this item, newest first, from the close commit back to `docs: specify 20261212-0954-menu-async-render`. In order from oldest to newest, they are `docs: specify`, `test: wait one turn before the menu tests read after a change` (task 01), `test: wait one turn before every menu read after a change` (task 03), `refactor: render the menu trees once and let signals redraw them` (task 02), and the close commit. Reverting only the `refactor` commit brings back the synchronous draw, and the tests still pass with the waits.

## Needs you

None. The change does not touch the page's markup on music.youtube.com, and the local end-to-end run covers the menu.

## Lessons

- Task 01 added waits to the reads it judged to be on the menu and missed four others in the same two files. The next task's check found them. A task that says "every read" should list the reads it found, file by file, and the lead should check that list before the task closes.
- The synchronous draw could go only after the tests waited. Remove a draw only after the tests that read it pass without it.

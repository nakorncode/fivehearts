---
id: 02
status: done
blocked_by: [01]
owns: [extension/src/menu.ts]
---

# Draw the menu's framework trees once, and let the signals redraw them

## Goal

The menu no longer calls the framework's render after each change. It renders each of its two trees once, at creation, and the signals redraw them after that.

## Acceptance

- [x] The synchronous draw helper and every call to it are gone from the menu module. The only render calls left are the one each tree gets at creation.
- [x] The open state, the status text, the category list, the sync state and the hidden flag are written only as signals. The view reads them while it renders.
- [x] refresh still writes a signal only when its value changes.
- [x] The menu and categories tests pass, with the waits from task 01.
- [x] The check passes: `npm --prefix extension run check` exits 0 with every test passing.
- [x] The end-to-end tests pass: `npm --prefix extension run e2e` exits 0 with 10 of 10 passing.

## Notes

- The page module must not change. The task's owned path is the menu module alone.
- Before you remove the draw, read the menu module in full. The draw runs after show, after refresh when something changed, and after each status change. Each of these now only writes a signal.
- The chip and the panel keep their containers, classes and attributes exactly as they are.
- Run the menu and categories test files alone, then the check, then the end-to-end run. Send each output to the scratchpad and read the totals from the file.
- Do not view the screenshot here; the lead views extension/e2e/screenshots/menu.png after the run.
- Run (menu.test.ts alone, before task 03): 4 tests, 3 pass, 1 fail. The chip test reads '' where it expects 'Overall' at its first assert, right after setup's refresh; the test has no wait there. categories.test.ts alone: 9 tests, 5 pass, 4 fail (rename, choose, delete, delete-keeps-other-tab). Check before task 03: 186 tests, 181 pass, 5 fail (the same 5). E2E: 10 of 10 pass.
- Resolved by task 03: the missing waits are now in the two test files. Final results: menu.test.ts 4 of 4, categories.test.ts 9 of 9 when run alone, check 186 of 186 with no error TS, e2e 10 of 10. The totals were read from the output files in the scratchpad (menu-wait3.txt, categories-wait3.txt, check-task03-menu.txt, e2e-task02-menu.txt).

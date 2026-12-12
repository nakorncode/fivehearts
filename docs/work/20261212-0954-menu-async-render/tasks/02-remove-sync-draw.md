---
id: 02
status: open
blocked_by: [01]
owns: [extension/src/menu.ts]
---

# Draw the menu's framework trees once, and let the signals redraw them

## Goal

The menu no longer calls the framework's render after each change. It renders each of its two trees once, at creation, and the signals redraw them after that.

## Acceptance

- [ ] The synchronous draw helper and every call to it are gone from the menu module. The only render calls left are the one each tree gets at creation.
- [ ] The open state, the status text, the category list, the sync state and the hidden flag are written only as signals. The view reads them while it renders.
- [ ] refresh still writes a signal only when its value changes.
- [ ] The menu and categories tests pass, with the waits from task 01.
- [ ] The check passes: `npm --prefix extension run check` exits 0 with every test passing.
- [ ] The end-to-end tests pass: `npm --prefix extension run e2e` exits 0 with 10 of 10 passing.

## Notes

- The page module must not change. The task's owned path is the menu module alone.
- Before you remove the draw, read the menu module in full. The draw runs after show, after refresh when something changed, and after each status change. Each of these now only writes a signal.
- The chip and the panel keep their containers, classes and attributes exactly as they are.
- Run the menu and categories test files alone, then the check, then the end-to-end run. Send each output to the scratchpad and read the totals from the file.
- Do not view the screenshot here; the lead views extension/e2e/screenshots/menu.png after the run.

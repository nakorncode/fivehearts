---
id: 01
status: open
blocked_by: []
owns: [extension/test/categories.test.ts, extension/test/menu.test.ts]
---

# Wait one turn before the menu tests read after a change

## Goal

The menu tests that read the DOM after a change wait one turn first, so they pass with or without a synchronous draw.

## Acceptance

- [ ] Each of the two files has a flush helper that waits one turn (a timer of zero), and calls it before every read of the menu after a change.
- [ ] No assertion is changed or removed, and the number of tests in each file is unchanged.
- [ ] Each file passes when run alone, with the synchronous draw still in place.
- [ ] The check passes: `npm --prefix extension run check` exits 0 with every test passing.

## Notes

- Do not change the menu module in this task.
- The flush helper is the one in extension/test/table-dialog.test.ts. Copy it.
- Reads after a change: extension/test/categories.test.ts reads the menu's hidden flag after each click or key (around lines 105 to 118). extension/test/menu.test.ts reads the chip and the pick buttons after clicks (around lines 78 to 89).
- Run each file alone, send its output to the scratchpad, and read the totals from that file.
- Run the check once at the end, in the foreground, with a 600000 ms timeout, and read its totals from a file.

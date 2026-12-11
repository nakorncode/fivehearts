---
id: 05
status: open
blocked_by: [04]
owns: [extension/src/play.ts, extension/test/play.test.ts]
---

# Remove the sort orders that only the form used

## Goal

Play keeps the orders "given" and "shuffle". The form's order list and the sort cases it used are gone, with their tests.

## Acceptance

- [ ] Before the change, a search finds no use of the order list outside play.ts and its tests, and records the result in
      the task notes.
- [ ] The order list, the title, album, artist and loved sort cases, and their tests are removed.
- [ ] The tests for "given" and "shuffle" still pass.
- [ ] `npm --prefix extension run check` passes.

## Notes

- Search `extension/src` and `extension/test` for the order list before deleting. Expect no user outside play.ts.
- In `extension/src/play.ts` keep `playChoices`, `fetchEntries`, the "given" case and the "shuffle" case. Remove the rest
  of the sort branches and the order list.
- Keep the loved dates in the library as they are: this change only stops play from reading them for order.
- Tests go in `extension/test/play.test.ts`. Remove the tests of the removed sort cases and of the order list.
- Run the test file alone while working. Send each run's output to a file in the scratchpad and read the totals from the
  file. At the end run `npm --prefix extension run check` once, in the foreground, and read its totals from a file.

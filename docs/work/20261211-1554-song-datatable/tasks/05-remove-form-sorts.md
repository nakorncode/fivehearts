---
id: 05
status: done
blocked_by: [04]
owns: [extension/src/play.ts, extension/test/play.test.ts, extension/src/table-dialog.ts, extension/test/table-dialog.test.ts, extension/src/menu.ts, extension/test/menu.test.ts, extension/src/page.ts]
---

# Remove the sort orders and the unused filter order

## Goal

Play keeps only the orders "given" and "shuffle". The form's order list, the sort cases it used, and the `order` field of
the table filter are gone, with their tests.

## Acceptance

- [x] Before the change, a search finds every use of the order list, of the `order` field of `TableFilter`, and of the
      removed sort cases. The result is recorded in the task notes.
- [x] The order list, the title, album, artist and loved sort cases, and their tests are removed.
- [x] The `Order` type of play.ts is `"given" | "shuffle"`.
- [x] The `order` field is removed from `TableFilter`, the menu's Show songs no longer sends it, and the tests that used
      it are updated.
- [x] The tests for "given" and "shuffle" still pass.
- [x] `npm --prefix extension run check` passes, and `npm --prefix extension run e2e` passes.

## Notes

- Search before the change: `ORDERS` only in play.ts and play.test.ts; the title/album/artist/loved sort cases only in
  play.ts and its test; `TableFilter.order` in table-dialog.ts, its test, and page.ts:312 (outside `owns`, so the field
  stays). menu.ts never passed an order; e2e uses none of them.
- Ran: play.test.ts 12/12, table-dialog 14/14, menu 4/4 before the field removal; after it check 143/143, e2e 5/5 pass.
- Ran (task 05b): removed `order` from TableFilter, its initial value, page.ts:312 and table-dialog.test.ts; check 143 pass / 0 fail, e2e 5 pass / 0 fail. Search of src, test and e2e: no other filter `order` key; the remaining `order` hits are play calls and the play callback signature, which stay.

- Search `extension/src` and `extension/test` for the order list, the `order` field and the removed cases before
  deleting. Record what you found. Expect no user outside play.ts, table-dialog.ts and menu.ts.
- In `extension/src/play.ts` keep `playChoices`, `fetchEntries`, the "given" case and the "shuffle" case. Remove the rest
  of the sort branches and the order list. Narrow the `Order` type to "given" and "shuffle".
- In `extension/src/table-dialog.ts` remove `order` from `TableFilter` and its initial value. Keep the rest.
- In `extension/src/menu.ts` remove the `order` value from the filter that Show songs passes to the table.
- Keep the loved dates in the library as they are: this change only stops play from reading them for order.
- Tests: in `extension/test/play.test.ts` remove the tests of the removed sort cases and of the order list. In
  `extension/test/table-dialog.test.ts` drop the `order` key of the filter literal (line 26 at the time of writing). In
  `extension/test/menu.test.ts` update the Show songs test so that it no longer expects an order.
- Run each test file alone while working. Send each run's output to a file in the scratchpad and read the totals from the
  file. At the end run `npm --prefix extension run check` once, in the foreground, and read its totals from a file.

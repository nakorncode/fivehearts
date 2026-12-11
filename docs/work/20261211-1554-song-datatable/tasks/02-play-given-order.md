---
id: 02
status: done
blocked_by: [01]
owns: [extension/src/play.ts, extension/test/play.test.ts]
---

# Play the songs in the order given

## Goal

Play accepts a new order, "given", which plays the songs in the order the caller listed them. The existing orders keep
working until the menu no longer uses them.

## Acceptance

- [x] A test is written first and fails before the change: `playChoices` with the choices c, a, b and the order "given"
      plays them in that order, using a fake app whose fetch answers in the order asked.
- [x] A test shows that "given" does not reorder when a batch fails and is split in halves: the songs that load come out
      in the order asked.
- [x] The order type accepts "given", and the existing order tests still pass.
- [x] `npm --prefix extension run check` passes.

## Notes

- In `extension/src/play.ts`, `sortEntries` gets a "given" case that returns the entries as they were fetched. Fetching
  already keeps the order of the ids, so no other change is needed in `fetchEntries`.
- Do not remove `ORDERS`, the other order cases, or their tests here: the menu still uses them until task 04.
- Tests go in `extension/test/play.test.ts`. Follow the fake app used by the tests already in that file.
- Run the test file alone while working. Send each run's output to a file in the scratchpad and read the totals from the
  file. At the end run `npm --prefix extension run check` once, in the foreground, and read its totals from a file.
- Before the change `node --test test/play.test.ts`: 12 tests, 10 pass, 2 fail (the two new "given" tests, on reading
  `localeCompare` of undefined). After: 12 pass, 0 fail.
- `npm --prefix extension run check`: 140 tests, 140 pass, 0 fail.

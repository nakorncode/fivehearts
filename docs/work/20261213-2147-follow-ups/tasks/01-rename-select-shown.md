---
id: 01
status: done
blocked_by: []
owns: [extension/src/table-rows.ts, extension/src/table-dialog.ts, extension/test/table-rows.test.ts]
---

# Rename the song table's select-all prop to onSelectShown

## Goal

The select-all prop of the song table is named onSelectShown in the source and in its test, and the test's call record key is selectShown. No behaviour changes.

## Acceptance

- [x] `grep -rn "onSelectPage\|selectPage" extension/src extension/test` prints nothing.
- [x] In extension/src/table-rows.ts the prop type, the destructuring and the onChange call all use onSelectShown.
- [x] In extension/src/table-dialog.ts the object key uses onSelectShown.
- [x] In extension/test/table-rows.test.ts the prop, the record key and the assertion use onSelectShown and selectShown.
- [x] `node --test test/table-rows.test.ts`, run in extension/, shows no failing test.
- [x] `npm --prefix extension run check` passes, with 266 tests passing and none failing.

## Notes

Lines found on 2026-12-13, before the change:

- extension/src/table-rows.ts line 28: the type `onSelectPage: (on: boolean) => void;`
- extension/src/table-rows.ts line 102: the destructuring in the props of the rows component
- extension/src/table-rows.ts line 124: `onChange: (event) => onSelectPage(event.currentTarget.checked),`
- extension/src/table-dialog.ts line 181: `onSelectPage: (on) => {`
- extension/test/table-rows.test.ts line 45: the record key `selectPage: []`
- extension/test/table-rows.test.ts line 55: `onSelectPage: (on) => calls.selectPage.push(on),`
- extension/test/table-rows.test.ts line 209: `assert.deepEqual(calls.selectPage, [true]);`

Result on 2026-12-13, after the change:

- The grep printed nothing (exit 1). `node --test test/table-rows.test.ts` in extension/ showed 18 tests, 18 pass, 0 fail (exit 0).
- `npm --prefix extension run check` exited 0 with 266 tests, 266 pass, 0 fail, and no "error TS" line.

Do not change the historical report of work item 20261212-1829-table-shown-wording. Send the output of the single test file and of the check to files in the scratchpad, and read the totals from those files. The lead makes the commit.

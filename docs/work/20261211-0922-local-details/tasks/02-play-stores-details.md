---
id: 02
status: done
blocked_by: [01]
owns: [extension/src/play.ts, extension/src/page.ts, extension/test/play.test.ts]
---

# Play by hearts stores the details it fetches

## Goal

Each queue fetch made by Play by hearts saves the title, artist and album it returns, without changing what
is played.

## Approach

In extension/src/play.ts, give playChoices an optional fifth parameter: onFetched, a function that receives the
entries returned by fetchEntries. Call it once, right after the fetch and before sorting. Do not change the
message text or the queue steps.

In extension/src/page.ts, find how the page already reaches the library storage and use the same storage for
the details key. Pass an onFetched callback that maps each entry to a title, artist and album, calls mergeDetails
with the current details map, and calls saveDetails. Load the map with loadDetails when the page starts, and
keep it in the page state. When the storage is null, skip the save and keep the map in memory.

Read extension/test/play.test.ts first. Add one test: playChoices with a fake app and an onFetched spy calls the
spy once with the entries that carry title, artist and album, and still returns the same message as before.

## Acceptance

- [x] The new test passes, and the existing play tests still pass.
- [x] `npm --prefix extension run check` passes.
- [x] `npm --prefix extension run e2e` passes.

## Notes

The browser test covers the page; no new browser test is needed in this row.

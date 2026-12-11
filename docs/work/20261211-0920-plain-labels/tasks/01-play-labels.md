---
id: 01
status: done
blocked_by: []
owns: [extension/src/play.ts, extension/test/play.test.ts]
---

# Sort labels and Shuffle first

## Goal

The ORDERS list in the play module holds the five sort options in this order, with these labels:
`shuffle` "Shuffle", `title` "Song name A–Z", `album` "Album name A–Z", `artist` "Artist name A–Z",
`loved` "Recently loved first".

## Approach

Change only the ORDERS constant. Keep the Order type, the keys and sortEntries as they are. In the test
file, assert that ORDERS deep-equals the five pairs in that order. The existing shuffle test must still pass.

## Acceptance

- [x] ORDERS has the five pairs in the order above, and a test asserts it.
- [x] `npm --prefix extension run check` passes.

## Notes

The menu's default sort is set in task 02.

---
id: 01
status: open
blocked_by: []
owns: [extension/src/details.ts, extension/test/details.test.ts]
---

# Details model: load, save and merge

## Goal

A new module keeps the title, artist and album of each song in its own browser storage key.

## Approach

Create extension/src/details.ts with these exports:

- DETAILS_KEY set to "fivehearts.details.v1".
- type Details = { title: string; artist: string; album: string }, and type DetailsMap = Record<string, Details>.
- loadDetails(storage: Storage | null): DetailsMap. A null storage, a missing value, invalid JSON, or a value
  that is not a plain object gives an empty map. Keep only entries whose value is a plain object; read each
  of the three fields as a string, and use "" for any field that is not a string.
- saveDetails(storage: Storage | null, map: DetailsMap): boolean. Returns false for a null storage or when
  setItem throws, and true otherwise.
- mergeDetails(map: DetailsMap, items: Array<{ videoId: string; title: string; artist: string; album: string }>): DetailsMap.
  Returns a new object and never changes its input. Skip an item whose videoId is empty. For each field, use
  the item's value when it is not empty, otherwise keep the stored value, otherwise "".

Do not import anything that touches the browser at load time. Create extension/test/details.test.ts with node:test
and assert on every rule above. Also assert that DETAILS_KEY differs from the library key exported by
extension/src/library.ts, and that the output of toItems in extension/src/sync.ts, for a library built with
setHearts, does not contain the text "title". Check the signature of toItems in extension/src/sync.ts before
writing that assertion.

## Acceptance

- [ ] Every rule in Approach has a test.
- [ ] `npm --prefix extension run check` passes.

## Notes

The play module and the page are changed in task 02.

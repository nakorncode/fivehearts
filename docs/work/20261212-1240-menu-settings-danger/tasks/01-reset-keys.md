---
id: 01
status: done
blocked_by: []
owns: [extension/src/reset.ts, extension/test/reset.test.ts]
---

# Name the storage keys that a reset deletes

## Goal

One module lists the four storage keys that hold this device's ratings, categories, song details and sync base,
and deletes exactly those keys. The sync on or off key and every other key are left alone.

## Acceptance

- [x] A new module exports the list of the four keys and a function that removes them from a storage.
- [x] A test removes the four keys and leaves a sync on key and an unrelated key in place.
- [x] A test on empty storage does not throw and leaves it empty.
- [x] A test checks the list of keys by value.
- [x] `node --test test/reset.test.ts` passes, read from its output file.

## Notes

- Create `extension/src/reset.ts`. Import `CATEGORY_KEY` and `STORAGE_KEY` from `./library.ts`, `DETAILS_KEY` from
  `./details.ts`, and `SYNC_BASE_KEY` from `./syncer.ts`. Do not import anything else.
- The module exports exactly:

```ts
export const DEVICE_KEYS: readonly string[] = [STORAGE_KEY, CATEGORY_KEY, DETAILS_KEY, SYNC_BASE_KEY];

export function clearDevice(storage: { removeItem(key: string): void }): void {
  for (const key of DEVICE_KEYS) {
    storage.removeItem(key);
  }
}
```

- Add a comment above `DEVICE_KEYS` in English: the four keys hold this device's ratings, categories, song
  details and sync base; the sync on or off key and the browser's synced copy are not touched.
- Create `extension/test/reset.test.ts` with `node:test` and `node:assert/strict`, following the style of the
  other test files in `extension/test/`. Use a small in-memory storage class with `getItem`, `setItem` and
  `removeItem` over a `Map`. The test that checks the list compares `DEVICE_KEYS` with the four key values by
  `deepEqual`.
- Do not change any other file. Do not run git add or git commit; the lead commits.
- Run the test file alone, with its output sent to a file in
  `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad\reset-test.txt`, and read the totals
  from that file: the summary lines start with `ℹ tests`, `ℹ pass` and `ℹ fail`.
- Do not run the full check; the lead runs it after the next task.
- Ran `node --test test/reset.test.ts` alone (output to the scratchpad reset-test.txt): tests 3, pass 3, fail 0, exit 0.
- The test file imports `SYNC_ON_KEY` from `../src/syncer.ts` to build the sync on case; the task text did not name it but it is an existing export.
- No other file changed; no git add or commit run.

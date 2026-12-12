---
id: 01
status: open
blocked_by: []
owns: [extension/src/plays.ts, extension/src/reset.ts, extension/test/plays.test.ts, extension/test/reset.test.ts]
---

# Add the local play store, the count rule and the reset key

## Goal

A new pure module keeps this device's play counts, applies the count rule and the reset, and the Danger
reset deletes the play key too.

## Acceptance

- [ ] `extension/src/plays.ts` exports `PLAYS_KEY` (`"fivehearts.plays.v1"`), the types `Play` (`{ total: number; last: number }`) and `PlaysMap` (`Record<string, Play>`), and the functions below.
- [ ] `loadPlays(storage: Storage | null): PlaysMap` returns an empty map for a null storage, a missing key, unparsable JSON, a non-object, or a storage that throws. It drops entries whose `total` or `last` is not a finite number, and skips the key `__proto__`.
- [ ] `countPlay(storage: Storage | null, videoId: string, now: number): boolean` reads the stored map again, adds one to `total` and sets `last` to `now` for `videoId` (a new entry starts at total 1), writes it back, and returns true. It returns false, and writes nothing, when storage is null, when the write throws, or when `videoId` is empty or `__proto__`.
- [ ] `resetPlays(storage: Storage | null): boolean` removes `PLAYS_KEY` and returns true; it returns false when storage is null or removal throws.
- [ ] `sample(seen: string | undefined, playing: string | null): { seen: string | undefined; play: string | null }` implements D1 and D2: when `playing` is null it returns `seen` unchanged and no play; when `seen` is undefined it sets `seen` to `playing` and no play; when `playing` equals `seen` it returns no play; otherwise it sets `seen` to `playing` and returns `play` equal to `playing`.
- [ ] `lastPlayedText(last: number): string` returns "" when `last` is 0 or not a finite positive number; otherwise the local calendar date as `YYYY-MM-DD` from `new Date(last)`, with the month and day padded to two digits.
- [ ] `extension/src/reset.ts` adds `PLAYS_KEY` to `DEVICE_KEYS`, and the comment above it names five keys: ratings, categories, song details, sync base and play counts. The sync on or off key and the browser's synced copy stay untouched.
- [ ] `extension/test/plays.test.ts` covers each function above, including the cases listed. `extension/test/reset.test.ts` is updated so that it expects five keys, and it passes.
- [ ] From the `extension` folder, `node --test test/plays.test.ts test/reset.test.ts` exits 0, and the output file shows every test passing. The whole-project check is run by the lead, not here.

## Notes

- Read `extension/src/details.ts` first: `plays.ts` follows its shape (own storage key, tolerant load, `Storage | null` argument, no DOM).
- Use `isPlainObject` from `extension/src/library.ts` for the object checks, as `details.ts` does.
- Do not import from `page.ts`, `menu.ts` or any DOM module.
- Do not change any other file. Do not run `git add` or `git commit`; the lead commits.
- Run the two test files together, with output sent to `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad\plays-store.txt`, and read the totals from that file (`ℹ tests`, `ℹ pass`, `ℹ fail`).

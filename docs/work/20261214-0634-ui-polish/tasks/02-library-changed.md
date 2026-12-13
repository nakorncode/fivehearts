---
id: 02
status: done
blocked_by: []
owns: [extension/src/library.ts, extension/test/library.test.ts]
---

# Keep the last change date of each song's hearts, and the clear message

## Goal

The library keeps when a song's hearts last changed in each category, beside its loved date, and
`clearMessage` gives the confirm text.

## Acceptance

- [x] A level change with a `when` sets `changed` to `when`; the same level leaves `changed` as it is.
- [x] Clearing a song's hearts removes both its `loved` and its `changed` in that category.
- [x] Without `when`, `setHearts` leaves `changed` as it is, so the existing tests pass unchanged.
- [x] `load` refuses a `changed` that is present and not a plain object, as it refuses `loved`.
- [x] Export carries `changed` only when there is some; import reads it back.
- [x] `mergeLibrary` carries `changed` with the same side choice it uses for `loved`.
- [x] `renameCategory` and `removeCategory` move or drop `changed` keys as they do `loved` keys.
- [x] `clearMessage("Sparkle", "Overall")` returns `Remove "Sparkle" from Overall? Its hearts and dates in this category are deleted.`
- [x] `clearMessage("  ", "slow")` returns `Remove this song from slow? Its hearts and dates in this category are deleted.`

## Notes

- `Library` gets `changed?: Record<string, Record<string, number>>`, with the same comment style as `loved`.
- `getChanged(library, videoId, category): number | undefined` follows `getLoved` exactly.
- `setChanged(library, videoId, category, when: number | undefined): Library` follows `setLoved` exactly:
  it returns the same object when nothing changes and deletes the key when the song's map is empty.
- `setHearts(library, videoId, category, hearts, when?: number): Library` (library.ts:91): compare the
  clamped new level with `getHearts`. When it differs and `when` is a finite number above 0, set
  `changed` to `Math.floor(when)` for that song and category. When the level is 0, clear `loved` and
  `changed` as the current code clears `loved`. When `when` is undefined, do not touch `changed`.
- `load` (library.ts:39): repeat the `loved` check for `changed`.
- `exportText`, `parseImport` and `mergeLibrary`: read `mergeLibrary` first. Carry `changed` the way it
  carries `loved`, with the same side choice. Export omits `changed` when there is none.
- `renameCategory` and `removeCategory`: do what they do for `loved`, for `changed`.
- `clearMessage(title: string, category: string): string`: trim the title; when it is empty, use
  `this song` without quotes. Otherwise use the title in double quotes.
- Tests first, in `test/library.test.ts`. Check one file at a time: `node --test test/library.test.ts`.
- Do not write HTML strings. Do not change other files.

## Result

- `node --test test/library.test.ts`: 42 tests, 42 pass, 0 fail.
- `npm --prefix extension run check`: exit 0, 283 tests, 283 pass, 0 fail.
- Export writes `changed` only when it holds at least one date (an empty map is omitted).

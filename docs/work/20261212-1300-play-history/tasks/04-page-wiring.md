---
id: 04
status: open
blocked_by: [03]
owns: [extension/src/page.ts]
---

# Count plays while the page runs, and wire the table and the reset to the page

## Goal

The page samples the player each second, counts a play through `plays.ts`, gives the table the stored counts, and
handles the Settings reset with one confirmation.

## Acceptance

- [ ] `startPage` in `extension/src/page.ts` keeps a `seen` value (`string | undefined`, starts undefined). A `setInterval` every 1000 ms calls `sample(seen, playingVideoId())`, stores the returned `seen`, and when `play` is not null calls `countPlay(detailsStore, play, Date.now())`. The interval starts after the first `refreshAll()`.
- [ ] The table host gets `plays: () => loadPlays(detailsStore)`, so each time the table computes its rows the counts are read from storage.
- [ ] The menu host gets `resetPlays`, which calls `window.confirm` with the text "Reset total views? Every play count on this device is deleted. Ratings and songs stay." When the answer is no, nothing changes. When it is yes, it calls `resetPlays(detailsStore)`; on true the menu status is "Play counts were deleted.", on false it is "Could not delete: browser storage is blocked.". Then `refreshAll()` runs. The texts are constants next to the other status texts of the page.
- [ ] `resetEverything` needs no change: it already calls `clearDevice`, which now includes the play key (task 01). Check this by reading the code, and say so in the task notes.
- [ ] The page does not render with Preact and writes no HTML strings; it keeps the existing DOM calls.
- [ ] `npm --prefix extension run check` is NOT run here; the lead runs it. Instead, run `node --test test/page.test.ts` from the `extension` folder if that file exists, with output sent to `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad\page-wiring.txt`, and read the totals from that file. If `test/page.test.ts` does not exist, write "no page unit test" in the task notes.
- [ ] The page's type check passes: from the `extension` folder run `npx tsc -p tsconfig.json --noEmit`, with output sent to `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad\tsc-page.txt`. Read the file: no line containing `error TS` is allowed.

## Notes

- Read `extension/src/page.ts` in full first, at least the parts that set up `state`, `store`, `detailsStore`, the `tableDialog` host, the `menu` host, `resetEverything` and the end of `startPage`.
- `playingVideoId()` already exists in `page.ts` and returns null when there is no player; use it.
- `detailsStore` is `store as Storage | null` already; pass it to the plays functions.
- The page's sampler is one interval for the page's life. Do not add a second one.
- Do not change any other file. Do not run `git add` or `git commit`; the lead commits.

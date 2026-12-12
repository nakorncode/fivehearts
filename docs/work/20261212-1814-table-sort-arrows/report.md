---
work_item: 20261212-1814-table-sort-arrows
created: 2026-12-12T18:14:00+07:00
---

# Report: Show a sort triangle on the sorted column of the song table

## Result

The sorted column of the song table now shows a small triangle: up when the column sorts ascending, down when it sorts descending. Unsorted columns show nothing. The header text and the accessible names are unchanged.

Not done yet: nothing is outstanding for this item. The owner still has to look at the triangle size on the live site (see Needs you).

## Try it

1. In the extension folder, run `npm ci` and then `npm run build`.
2. Reload the extension from the `dist` folder in `chrome://extensions`.
3. Open the menu, choose Show songs, and look at the Song header. It shows an up triangle.
4. Click the Song header. The triangle turns down.

## Checked

- The sorted header shows an up triangle when ascending, and a down triangle when descending: ran, in the end-to-end test.
- The other headers show no triangle: ran, in the same end-to-end test.
- The header text and the accessible names are unchanged, so the existing tests still pass: ran, in the end-to-end suite (17 of 17).
- `npm --prefix extension run check` passes: ran, 266 passing, 0 failing, with no type errors.
- The table screenshot was looked at: the up triangle sits beside Song.

## What changed on the way

- The first attempt drew the arrows as text (▲, ▼) in CSS. Chrome counts generated text in a button's accessible name, so the header became "Song ▲", and 14 end-to-end tests failed on their column lookups. The triangle is now drawn with borders on the header's `::after`, with empty content, so no text reaches the name (decision D2).

## Unsure choices

- None outstanding. D1 to D3 are from the owner's words and from the assistant's own choices, with no `proposed` decision.

## Needs you

- Check the triangle size on the live YouTube Music site by hand. The local fixture page shows it at the header's size, but the live page may use a different font size.

## Undo

The work is merged into `master` by fast-forward. To take it back, revert these commits, newest first: the close commit, the review commit (if any), `e81edf5` (the triangle change), and the specification commit `0f87b51`.

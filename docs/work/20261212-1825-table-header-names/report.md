---
work_item: 20261212-1825-table-header-names
created: 2026-12-12T18:25:00+07:00
---

# Report: Rename the two play headers of the song table

## Result

The song table's two play columns now read "Total played" for the count and "Last played" for the last play date. They
replace "Plays here" and "Last played here". The data, the sorting and the storage are unchanged, and the counts are still
kept on this device only.

Not done yet: nothing is outstanding for this item.

## Try it

1. In the extension folder, run `npm ci` and then `npm run build`.
2. Reload the extension from the `dist` folder in `chrome://extensions`.
3. Open the menu, choose Show songs, and read the headers after Album: "Total played" and "Last played".

## Checked

- The headers read "Total played" and "Last played": ran, in the table dialog and table rows unit tests (26 and 18 passing).
- No source, test or end-to-end file still uses the old names: ran, a search of `extension/` finds none.
- `npm --prefix extension run check` passes: ran, 266 passing, 0 failing, with no type errors.
- `npm --prefix extension run e2e` passes: ran, 17 passing, 0 failing. The table screenshot was looked at, and it shows the new headers.

## Unsure choices

- None outstanding. D1 is from the owner's words. D2 and D3 are the assistant's own choices, with no `proposed` decision.

## Needs you

- Nothing outstanding.

## Undo

The work is merged into `master` by fast-forward. To take it back, revert these commits, newest first: the close commit,
the header rename `a64b2b1`, and the specification commit `(docs: specify 20261212-1825-table-header-names)`.

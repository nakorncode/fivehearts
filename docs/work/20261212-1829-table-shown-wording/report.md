---
work_item: 20261212-1829-table-shown-wording
created: 2026-12-12T18:29:00+07:00
---

# Report: Say "shown" instead of "on this page" in the song table

## Result

The song table's select-all box now reads "Select all shown songs", and its property is named `allShown`. The table
has no pages, so the old wording "on this page" was wrong. The box still selects only the rows drawn so far, as before.

Not done yet: one name is left for the owner to choose (see Needs you).

## Try it

1. In the extension folder, run `npm ci` and then `npm run build`.
2. Reload the extension from the `dist` folder in `chrome://extensions`.
3. Open the menu, choose Show songs, and hover the select-all box in the header. Its name is "Select all shown songs".

## Checked

- The select-all box is labelled "Select all shown songs": ran, in the table rows unit tests (18 passing).
- The property is `allShown` in the table rows and the table dialog: ran, by a search, and by the unit tests (26 passing in the table dialog).
- No "on this page" or "allOnPage" is left under `extension/`, apart from two comments in `page.ts` that mean the web page: ran, by a search.
- The box still selects the shown rows: ran, in the existing table dialog unit tests.
- `npm --prefix extension run check` passes: ran, 266 passing, 0 failing, with no type errors.
- `npm --prefix extension run e2e` passes: ran, 17 passing, 0 failing.

## Unsure choices

- The box still selects only the rows drawn so far, not every matching row. The name now says so. Source: noted; the
  owner may want every matching row later, and this is not changed here.

## Needs you

- Choose whether the select-all box should select every matching row, or stay with the rows drawn so far.
- The prop `onSelectPage` still says "Page" in `extension/src/table-rows.ts` and `extension/src/table-dialog.ts`. It
  names the same select-all action. Renaming it to `onSelectShown` is a small follow-up, outside this item's scope.

## Undo

The work is merged into `master` by fast-forward. To take it back, revert these commits, newest first: the close commit,
the shown-wording change `793798e`, and the specification commit `b8aea13`.

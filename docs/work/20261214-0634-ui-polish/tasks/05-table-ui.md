---
id: 05
status: done
blocked_by: [01, 02, 03, 04]
owns: [extension/src/table-dialog.ts, extension/src/table-rows.ts, extension/src/table-bars.ts, extension/src/songtable.ts, extension/test/table-dialog.test.ts, extension/test/table-rows.test.ts, extension/test/table-bars.test.ts, extension/test/songtable.test.ts]
---

# Show the date columns, the Columns menu and icon hearts in the song table

## Goal

The song table shows the two date columns, hides the columns the owner hid, draws its hearts with the
category icons, and uses the shared stylesheet. A click calls the host's `rate`; the host, not the table,
asks the confirm (task 08).

## Acceptance

- [x] The table shows `Date loved` and `Last changed`. Hidden columns are not rendered.
- [x] A row's `loved` and `changed` are the dates in the category the filter names; with All they are Overall's.
  `tableRows` in `songtable.ts` fills both. Test in `songtable.test.ts`.
- [x] The Song column is always shown, even when storage lists `title` among the hidden columns. Test in `table-dialog.test.ts`.
- [x] Date cells show `Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" })` in a `time`
  element with `dateTime` set; a missing date is an empty cell.
- [x] The Columns button opens a `.fh-popover` with one checkbox per hideable column. Changing a checkbox
  saves the choice with `saveHidden` and re-renders. Escape and a click outside close it.
- [x] Each heart button holds `iconNode(iconFor(icons(), category), solid)`; `solid` is true up to the level and false above.
  No `♥` or `♡` text remains in `table-rows.ts`.
- [x] A click on a heart calls `host.rate(videoId, level)` and does not show a confirm.
- [x] The table root has `UI_CLASS` and the popover has `POPOVER_CLASS`. Table buttons, the select and the checkboxes
  keep only the look from `BASE_CSS` and the table's own rules.

## Notes

- `TableHost` (table-dialog.ts:13) gains `icons: () => Record<string, IconPreset>`. Its `rate` signature stays the same.
- `tableRows` in `songtable.ts` builds each `SongRow`. Add `changed: getChanged(library, song.videoId, category ?? CATEGORY)`
  beside the existing `loved` line, and import `getChanged`. `SongRow.changed` already exists (task 04). Its doc comment
  already says `loved` is Overall's for All, so do not change that rule.
- Header filter: keep a column when `!column.hideable || isShown(hidden, column.id)`, so Song is always shown even if storage lists `title`.
- Read the device-only column choice with `loadHidden(localStorage)` inside a try block; blocked storage gives `[]`.
  Render the header from `columnsFor(categoryNames(library))` filtered by `isShown`. Keep the sort arrows.
- The header and body cells must line up, so use the same visible column list in both.
- Table styles: keep the existing style constant in `table-dialog.ts` (lines 48-67) and add the table rules to it.
  Import `BASE_CSS`, `UI_CLASS` and `POPOVER_CLASS` from `style.ts`. The primary action, Play all matching, is the
  one solid button; the others are outlined in muted text. No border-radius above 12px, no shadow except on `.fh-popover`.
- Tests first, one file at a time: `node --test test/table-rows.test.ts`, `test/table-bars.test.ts`, `test/table-dialog.test.ts`.
- Do not write HTML strings. Do not change other files.

## Result

Tests, one file each: songtable 37 of 37 pass, table-rows 20 of 20 pass, table-bars 21 of 21 pass, table-dialog 31 of 31 pass.

`npm --prefix extension run check` fails at the typecheck step: `src/page.ts(312,36)` TS2741, `icons` is missing in the host
object because `TableHost` now requires it. `page.ts` belongs to task 08, so the build and the test step did not run.
- Lead: `icons` is optional in `TableHost`, and the table falls back to the default heart while `page.ts` does not supply it (task 08 does). The check at this commit: 333 tests pass, 0 fail.

---
id: 01
status: done
blocked_by: []
owns: [extension/src/library.ts, extension/src/songtable.ts, extension/src/table-state.ts, extension/src/table-bars.ts, extension/src/table-dialog.ts, extension/test/library.test.ts, extension/test/songtable.test.ts, extension/test/table-state.test.ts, extension/test/table-bars.test.ts, extension/test/table-dialog.test.ts]
---

# Song table: the All filter in the rows and the table bar

## Goal

When this task is done, the table's filter accepts All as `null`, the row rules keep a song under All when any category
holds hearts in range, the loved dates under All come from Overall, and the category select lists All first.

## Acceptance

- [x] `TableFilter.category` is `string | null`; `null` means All. The table state starts on All.
- [x] `selectSongs` and the table rows accept `null`. With `null`, a song is kept when any category's hearts are within lowest and highest. A unit test covers a song rated 5 in one category and 0 in the others, and a song rated 0 everywhere.
- [x] With `null`, the loved date of a song comes from Overall. A unit test covers it.
- [x] A category named "All" still filters by that category's own name. A unit test covers it.
- [x] The table bar's category select lists All first, with the value `""`, which the bar sends as `null`. A unit test reads the option order and the value it sends.
- [x] Every existing test for a named category passes unchanged in expected values.
- [x] Each test file in owns passes when run alone, with its output in a file and its totals read from the file.
- [x] `npm --prefix extension run check` passes, and its totals are read from the output file.

## Notes

- Read `library.ts` around `selectSongs`, `ratedCount` and the category helpers, then `songtable.ts` around `tableRows`,
  then `table-state.ts` (its default filter is currently an empty category), then `table-bars.ts` (the category select).
- The menu and the page wiring are task 02, not this task. Do not change `page.ts` or the menu.
- Keep the Preact calls as `h()`; no HTML strings.
- Run one test file at a time while you work, and send each run's output to a file in C:\Users\nakorncode\AppData\Local\Temp\claude\s\244596562274\scratchpad. Run the check once at the end in the foreground with a 600000 ms timeout, and send its output to a file too.
- Do not commit. The lead commits.

## Closing note

- `table-dialog.test.ts` had a helper that indexed hearts by the filter's category, which no longer typechecks with `null`. It now has an any-category branch for `null`. `table-dialog.ts` itself needed no change.
- The table-state initial filter test now expects `null`, as the spec requires.

---
id: 01
status: done
blocked_by: []
owns: [extension/src/table-dialog.ts, extension/test/table-dialog.test.ts, extension/test/table-rows.test.ts, extension/e2e/extension.test.ts]
---

# Song table: rename the two play headers

## Goal

When this task is done, the song table headers read "Total played" and "Last played", and no source or test file still
uses "Plays here" or "Last played here".

## Acceptance

- [x] `extension/src/table-dialog.ts` labels the plays column "Total played" and the last played column "Last played". The keys `plays` and `lastPlayed` do not change.
- [x] `extension/test/table-dialog.test.ts` expects the new header list: "", "Song", "Artist", "Album", "Total played", "Last played", "Label overall", "Label fun".
- [x] `extension/test/table-rows.test.ts` uses the new labels for the column pairs and for the header names it checks, and sorts by the same column keys.
- [x] `extension/e2e/extension.test.ts` finds the headers by "Total played" and "Last played".
- [x] A search of `extension/` (excluding node_modules) finds no "Plays here" and no "Last played here".
- [x] Each test file in owns passes when run alone, with its output in a file and its totals read from the file.
- [x] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [x] `npm --prefix extension run e2e` passes, and the table screenshot is looked at.

## Notes

- The exact lines that hold the old names, as of this task's start:
  - `extension/src/table-dialog.ts` lines 74 and 75 (`["plays", "Plays here"]`, `["lastPlayed", "Last played here"]`).
  - `extension/test/table-dialog.test.ts` line 133 (the expected header list).
  - `extension/test/table-rows.test.ts` lines 13 and 14 (the column pairs), line 83 (the header list), lines 89 and 90 (the `sortOf` checks).
  - `extension/e2e/extension.test.ts` lines 402 and 403 (`columnHeader` waits).
- Change the header text only. Do not change any key, cell value or storage key.
- Do not change `docs/` files other than this work item's own, and do not change the roadmap. The lead writes the roadmap and the spec.
- Run one test file at a time while you work, and send each run's output to a file in C:\Users\nakorncode\AppData\Local\Temp\claude\s\244596562274\scratchpad. Run the check once at the end in the foreground with a 600000 ms timeout, and the e2e suite once in the foreground with a 600000 ms timeout; send both outputs to files too.
- Do not commit. The lead commits.

## Closing note

- The lead checked the diff and the totals in the scratchpad: unit 26 and 18 pass, check 266 of 266 with 0 TypeScript errors, e2e 17 of 17. No old header name remains under extension/.

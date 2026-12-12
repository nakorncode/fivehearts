---
id: 02
status: done
blocked_by: [01]
owns: [extension/src/songtable.ts, extension/src/table-rows.ts, extension/src/table-dialog.ts, extension/test/songtable.test.ts, extension/test/table-rows.test.ts, extension/test/table-dialog.test.ts]
---

# Show plays and the last play time as sortable song-table columns

## Goal

The song table has two columns after Album, "Plays here" and "Last played here". They show the stored counts,
sort like the other columns, and read the counts through a host call.

## Acceptance

- [x] `SongRow` in `extension/src/songtable.ts` has `plays: number` and `lastPlayed: number`.
- [x] `tableRows` takes a sixth parameter, `plays: PlaysMap`, after `highest`. A row's `plays` is the entry's `total`, or 0 when the song has no entry; `lastPlayed` is the entry's `last`, or 0. Own-property lookup, as the details lookup does.
- [x] `sortRows` sorts the column keys `"plays"` and `"lastPlayed"` by the row fields as numbers, a missing value counting as 0, in both directions. Neither key is treated as text, and the hearts map is not read for them.
- [x] `extension/src/table-rows.ts` shows the `plays` cell as its number, and the `lastPlayed` cell as `lastPlayedText(row.lastPlayed)` from `plays.ts`.
- [x] `extension/src/table-dialog.ts` lists the columns as Song, Artist, Album, then `["plays", "Plays here"]` and `["lastPlayed", "Last played here"]`, then the categories. `TableHost` has no plays member: the dialog gets its rows from `host.rows`, and the page builds those rows with `tableRows`, so task 04 passes the plays map there (see Notes).
- [x] Tests: `songtable.test.ts` covers the counts in `tableRows` (a played song, a song never played, a song with an entry for another id), and the numeric sort of both keys in both directions. `table-rows.test.ts` covers the header labels and the two cell texts (for a never-played song the last-played cell is empty). `table-dialog.test.ts` is updated for the new host method and still passes.
- [x] From the `extension` folder, `node --test test/songtable.test.ts test/table-rows.test.ts test/table-dialog.test.ts` exits 0, and the output file shows every test passing. The whole-project check is run by the lead, not here.

## Notes

- Read `extension/src/songtable.ts` (`tableRows`, `compareColumn`, `sortRows`), `extension/src/table-rows.ts` (`cellText`) and `extension/src/table-dialog.ts` (`SONG_COLUMNS`, `TableHost`, `rowsFor`) first.
- The category columns keep their keys, which are category names. Do not change that.
- Do not change any other file. Do not run `git add` or `git commit`; the lead commits.
- Run the three test files together, with output sent to `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad\table-columns.txt`, and read the totals from that file.
- Before the code change the new tests failed (11 of 45 failed, exit 1); after it, the totals were 45 run, 45 pass, 0 fail (exit 0).
- `npx tsc -p tsconfig.json --noEmit` shows three errors. `src/page.ts` 311 (TableHost.plays missing) and 312 (tableRows given 5 of 6 arguments) belong to task 04. `test/table-state.test.ts` 8 has a SongRow literal without plays and lastPlayed; that file is not in `owns`, so it is left for the lead.
- The dialog makes no call to the songtable `tableRows`; the only call is in `src/page.ts` (rows for the host), so `host.plays()` had no call site in this task. Lead decision after the run: `TableHost.plays` was removed from `table-dialog.ts` and its test stub, because the dialog never reads it. The page's `rows` host passes the plays map to `tableRows` as the sixth argument; that is task 04.
- Lead edit outside `owns`: `test/table-state.test.ts` row helper now sets `plays: 0` and `lastPlayed: 0`, so its `SongRow` literal type-checks.
- After the lead's edits: `node --test test/songtable.test.ts test/table-rows.test.ts test/table-dialog.test.ts test/table-state.test.ts`, tests 54, pass 54, fail 0. `tsc` exits 1 with one line, `src/page.ts(312,23): error TS2554: Expected 6 arguments, but got 5.`, which task 04 removes. This commit therefore leaves the whole-project type check failing until task 04 lands.

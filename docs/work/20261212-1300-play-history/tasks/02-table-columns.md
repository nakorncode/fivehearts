---
id: 02
status: open
blocked_by: [01]
owns: [extension/src/songtable.ts, extension/src/table-rows.ts, extension/src/table-dialog.ts, extension/test/songtable.test.ts, extension/test/table-rows.test.ts, extension/test/table-dialog.test.ts]
---

# Show plays and the last play time as sortable song-table columns

## Goal

The song table has two columns after Album, "Plays here" and "Last played here". They show the stored counts,
sort like the other columns, and read the counts through a host call.

## Acceptance

- [ ] `SongRow` in `extension/src/songtable.ts` has `plays: number` and `lastPlayed: number`.
- [ ] `tableRows` takes a sixth parameter, `plays: PlaysMap`, after `highest`. A row's `plays` is the entry's `total`, or 0 when the song has no entry; `lastPlayed` is the entry's `last`, or 0. Own-property lookup, as the details lookup does.
- [ ] `sortRows` sorts the column keys `"plays"` and `"lastPlayed"` by the row fields as numbers, a missing value counting as 0, in both directions. Neither key is treated as text, and the hearts map is not read for them.
- [ ] `extension/src/table-rows.ts` shows the `plays` cell as its number, and the `lastPlayed` cell as `lastPlayedText(row.lastPlayed)` from `plays.ts`.
- [ ] `extension/src/table-dialog.ts` lists the columns as Song, Artist, Album, then `["plays", "Plays here"]` and `["lastPlayed", "Last played here"]`, then the categories. `TableHost` gets `plays: () => PlaysMap`, and every call to `tableRows` in the dialog passes `host.plays()`.
- [ ] Tests: `songtable.test.ts` covers the counts in `tableRows` (a played song, a song never played, a song with an entry for another id), and the numeric sort of both keys in both directions. `table-rows.test.ts` covers the header labels and the two cell texts (for a never-played song the last-played cell is empty). `table-dialog.test.ts` is updated for the new host method and still passes.
- [ ] From the `extension` folder, `node --test test/songtable.test.ts test/table-rows.test.ts test/table-dialog.test.ts` exits 0, and the output file shows every test passing. The whole-project check is run by the lead, not here.

## Notes

- Read `extension/src/songtable.ts` (`tableRows`, `compareColumn`, `sortRows`), `extension/src/table-rows.ts` (`cellText`) and `extension/src/table-dialog.ts` (`SONG_COLUMNS`, `TableHost`, `rowsFor`) first.
- The category columns keep their keys, which are category names. Do not change that.
- Do not change any other file. Do not run `git add` or `git commit`; the lead commits.
- Run the three test files together, with output sent to `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad\table-columns.txt`, and read the totals from that file.

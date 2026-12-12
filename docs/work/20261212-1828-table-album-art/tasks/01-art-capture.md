---
id: 01
status: blocked
blocked_by: []
owns: [extension/src/songs.ts, extension/test/songs.test.ts, extension/src/table-dialog.ts, extension/src/table-rows.ts, extension/test/table-rows.test.ts, extension/e2e/extension.test.ts]
---

# Song table: capture the album art of a song

## Goal

When this task is done, the song table keeps the art of each song it has seen and shows it in a full mode. This task is
not started: it waits for the research's open questions.

## Acceptance

- [ ] The research record's open questions are answered by a captured queue response, written into the record.
- [ ] The art is read from where the answer says it is, and stored with the song's device-only details.
- [ ] The full mode shows a small art beside each song, and the compact mode is unchanged.
- [ ] Each test file in owns passes when run alone, with its output in a file and its totals read from the file.
- [ ] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [ ] `npm --prefix extension run e2e` passes, and the table screenshot is looked at.

## Notes

- Blocked. The album art source for a song outside the queue is unverified. The owner must capture one queue response in
  their own browser, as the research record says, before any code is written.
- The run did not change any code for this task. Its owned paths are listed for the work that comes after the capture.
- The lead set this task aside on 2026-12-12, and the roadmap row R53 names this branch.

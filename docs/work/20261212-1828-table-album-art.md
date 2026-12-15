---
status: blocked
created: 2026-12-12T18:28:00+07:00
---

# Song table: full mode with small album art

## Problem

The song table has one mode, the compact one. The owner wants a full mode that also shows a small album art for
each song, and the compact mode stays as it is. Plan row R53.

The album art source is open. The research record `docs/research/20261212-1828-album-art-source.md` says that
the queue items held art URLs on 2026-12-08, that the extension keeps no art field, and that it is not known
whether a song outside the queue has art. One queue response captured in the owner's browser settles it.

## Decisions

None yet. The full mode needs the answer to the research's open questions before its design can be written.

## Done when

- [ ] The research's open questions are answered by a captured queue response, recorded in the research record.
- [ ] The decisions are written from that answer, and the tasks are then refined.
- [ ] The full mode and the compact mode are both available in the table, and the compact mode is unchanged.
- [ ] `npm --prefix extension run check` and `npm --prefix extension run e2e` pass, and the table screenshot is
      looked at.

## Tasks

- [ ] T1 Capture the album art of a song, keep it with the song's device-only details, and show it in the full
      mode. Files: `extension/src/songs.ts`, `extension/src/table-dialog.ts`, `extension/src/table-rows.ts`,
      and their tests in `extension/test/` and `extension/e2e/extension.test.ts`. Check: the two commands above.
      Blocked: the album art source for a song outside the queue is unverified, and the owner must capture one
      queue response in their own browser, as the research record says, before any code is written.

The branch `loom/20261212-1828-table-album-art` holds the earlier spec and task in the old folder format,
`docs/work/20261212-1828-table-album-art/`. Delete that folder when the work resumes on that branch.

## Result

Not written: the work is not done.

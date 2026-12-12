---
id: 01
status: done
blocked_by: []
owns: [extension/src/table-rows.ts, extension/test/table-rows.test.ts, extension/src/table-dialog.ts, extension/e2e/extension.test.ts]
---

# Song table: links on the title, artist and album

## Goal

When this task is done, the title, artist and album cells of the song table are links as the spec says, the link colour
is set in the table's style, and the check and the end-to-end suite pass.

## Acceptance

- [x] The title cell is a link to `https://music.youtube.com/watch?v=<videoId>`, with target `_blank` and rel `noopener`. A unit test reads the href and attributes of a title cell.
- [x] The artist and album cells link to `https://music.youtube.com/search?q=<name>`, with the name URL-encoded. A unit test reads the href of a name with spaces and a non-ASCII character.
- [x] An empty artist or album renders plain text, no link. A unit test checks it.
- [x] A click on a link does not change the row's checkbox, as a unit test of the row click shows.
- [x] The cell text is unchanged. The existing table row tests and table dialog tests still pass without a change to their expected text.
- [x] The table dialog's style string gives links the table's text colour, with an underline on hover.
- [x] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [x] One end-to-end test checks that the title link of Sparkle points to its watch page. `npm --prefix extension run e2e` passes, and the table screenshot is looked at.

## Notes

- Read `table-rows.ts` and its test first. The helpers `cellText` and the body rows are where the cells are built; render a link there only for the three song columns.
- Build the two URLs in pure helpers in `table-rows.ts`, and export them so the tests can use them.
- The e2e fixture's Sparkle row has a video id; read it from the fixture's queue data in `extension/test/fixtures.ts` or the e2e setup, not by guessing.
- Run one test file at a time while you work, and send each run's output to a file in C:\Users\nakorncode\AppData\Local\Temp\claude\s\244596562274\scratchpad. Run the check once at the end in the foreground with a 600000 ms timeout, and the e2e suite once in the foreground with a 600000 ms timeout; send both outputs to files too.
- Do not commit. The lead commits.

## Closing note

- The implementer reports an untitled row keeps an empty title link, because the title cell was never shown as the video id. The notes above said it was, which was wrong. The cell text stays as it was, as the acceptance requires.
- The live watch and search URLs are not verified on the live site. The owner checks them by hand.

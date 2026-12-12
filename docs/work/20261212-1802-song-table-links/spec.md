---
id: 20261212-1802-song-table-links
status: active
created: 2026-12-12T18:02:00+07:00
kind: feature
---

# Song table: links on the song, artist and album

## Problem

The song table shows the title, artist and album as plain text. The owner wants a click on a name to go to its page on YouTube Music. Roadmap row R48.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The song title links to `https://music.youtube.com/watch?v=<videoId>`. | The video id is stored for every row, so the watch page is exact. | the owner's words, 2026-12-12; the URL shape, assistant |
| D2 | The artist and the album link to `https://music.youtube.com/search?q=<name>`, with the name URL-encoded. | No artist or album id is stored, so the link searches by name. | assistant (assumption, recorded in R48 of the roadmap) |
| D3 | Each link opens in a new tab with `rel="noopener"`. | The table stays open and its state is kept. | assistant |
| D4 | An empty artist or album shows plain text, with no link. | A search for an empty name leads nowhere. | assistant |
| D5 | Links take the table's text colour and show an underline on hover. | They read as text and still say they can be clicked. | assistant |

## Acceptance

- [ ] The title cell is a link to `https://music.youtube.com/watch?v=<videoId>`, with target `_blank` and rel `noopener`. Checked by a unit test of the table rows.
- [ ] The artist and album cells are links to the YouTube Music search for their name, with the name URL-encoded. Checked by a unit test that reads the href of a name with spaces and a non-ASCII character.
- [ ] An empty artist or album renders no link. Checked by a unit test.
- [ ] A click on a link does not change the row's checkbox and does not close the table. Checked by a unit test of the row click, and by the dialog test that a click inside the panel keeps it open.
- [ ] The cell text is unchanged, so the existing sort and filter tests still pass without a change to their expected text.
- [ ] Links take the table's text colour and show an underline on hover. Checked by reading the style rule in the table dialog module.
- [ ] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [ ] `npm --prefix extension run e2e` passes, the title link of Sparkle is checked to point to its watch page, and the table screenshot is looked at.

## Out of scope

- Links to the artist or album page itself. That needs their ids, which the extension does not store.
- Any change to the play buttons, the footer or the batch scroll.

## Technical shape

`table-rows.ts` gets two small pure helpers: one builds the watch URL from a video id, and one builds the search URL from a name. The title, artist and album cells use them when the text is not empty. The link colour and hover rule go in the table dialog's style string.

## Registration points

- None. No skill, roadmap-only change beyond this row's Work and Status.

## Risks and unverified facts

- The watch URL shape `https://music.youtube.com/watch?v=<id>` is a widely used form; the live site is checked by the owner by hand, as the roadmap says for R33.
- The search URL shape `https://music.youtube.com/search?q=<name>` is assumed. Verified by a local check only if the e2e run can open it; otherwise it stays assumed and the report says so.

## Provenance

- The owner's words in chat, 2026-12-12: clicking the song name, artist or album should go to the link.
- The table map of 2026-12-12 and the roadmap row R48.

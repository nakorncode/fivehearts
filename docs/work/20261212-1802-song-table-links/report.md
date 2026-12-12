---
work_item: 20261212-1802-song-table-links
created: 2026-12-12T18:04:46+07:00
---

# Report: Links on the song, artist and album in the song table

## Result

A click on a song title in the song table opens its page on YouTube Music. A click on the artist or the album opens a
YouTube Music search for that name. Each link opens in a new tab. An empty artist or album stays plain text. The links
take the table's text colour and show an underline when the pointer is over them.

Not done: links to the artist or album page itself. Those need ids, which the extension does not store.

## Try it

1. In the extension folder, run `npm ci` and then `npm run build`.
2. Reload the extension from the `dist` folder in `chrome://extensions`.
3. Open music.youtube.com, open the song table, and click a song title. Its watch page should open in a new tab.
4. Click an artist name. A YouTube Music search for that artist should open in a new tab.

## Checked

- The title link points to the watch page of its video id, and the artist and album links search for their name with
  the name encoded: ran, in the table row unit tests.
- An empty artist or album renders as plain text, with no link: ran, in the table row unit tests.
- A click on a link does not change the row's checkbox, and the table stays open: ran, in the unit tests and the dialog
  tests.
- `npm --prefix extension run check` passes: ran, 249 passing, 0 failing, with no type errors.
- `npm --prefix extension run e2e` passes: ran, 15 passing, 0 failing. The title link of Sparkle is checked against its
  watch page, and the table screenshot was looked at. The links show in the table's text colour.

## Unsure choices

- The watch URL shape `https://music.youtube.com/watch?v=<id>` and the search URL shape
  `https://music.youtube.com/search?q=<name>` were not tried on the live site. Source: assistant.
- The artist and album links search by name, because no ids are stored. Source: assistant, recorded as an assumption on
  the roadmap row.
- An untitled song keeps an empty title link, because the cell text stays as it was. Source: assistant.

## Needs you

- Click a title, an artist and an album on the live YouTube Music site, and check that each opens the page you expect.
  The run checked only the local fixture page.

## Undo

The work is merged into `master` by fast-forward. To take it back, revert these commits, newest first: the close
commit, the review commit, `6c23338` (links), and the specification commit that starts this item.

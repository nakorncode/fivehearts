---
id: 20261208-1951-view-counts-on-pages
created: 2026-12-08T19:51:26+07:00
work_item: none
status: current
superseded_by: none
---

# Which view or play counts do the public YouTube Music pages show, for which item, and over what period?

## Question

On the public YouTube Music pages a visitor opens (search results, an album page, an artist page), which view or play counts are shown, for which item (a song, a video, a playlist, or the whole album), and do they cover all time or a period?

The decision that waits on it: whether R12 (worldwide popularity of all time) and R13 (worldwide popularity this month) can take their figures from what the page already shows, and over what period those figures run. Both rows are `deferred` in `docs/ROADMAP.md`.

This record builds on `20261208-1804-view-count-local-access.md`. What still holds from it: the terms analysis and the option table are not repeated here. The API route stays the only route that the policies clearly allow, and it returns a current lifetime total per video, not a period figure. This observation does not change that.

## Answer

- **The pages show counts, and each count belongs to one item:**
  - Songs (search results, album track lists, artist top songs) show "N plays" per row, with no period label.
  - Videos (search results, artist videos) show "N views" per row, with no period label.
  - Playlists (search results, artist playlists) show "N views" per playlist.
  - Albums show no count, only the year.
  - Artists show "N monthly audience" in the header. This is the only figure on these pages with a period label, and it belongs to the artist, not to a song. In search results an artist row shows "N subscribers".
- **For R12:** a per-song all-time figure is shown on the page, one per row. The page does not say what the figure covers, so whether it is lifetime is unverified. A song with several versions shows a separate count for each row.
- **For R13:** no per-song monthly figure appears on these pages. The artist's "monthly audience" is a period figure for the artist only, and its definition is not on the page.
- **Scope of this observation:** it was made in a signed-in Chrome profile, since the sidebar showed the profile's library. A signed-out visit was not checked, so the answer is for a signed-in visitor only.

## Findings

| Finding | State | Source |
|---|---|---|
| Search results show "N plays" on song rows, for example "3.7B plays" on a song by a well-known artist | verified | page text of `https://music.youtube.com/search?q=popular+songs`, signed-in profile |
| Search results show "N views" on video rows, for example "213M views" | verified | same page |
| Search results show "N views" on playlist rows, for example "322M views" | verified | same page |
| Search results show album rows with the year only, and no count | verified | same page |
| Search results show "N subscribers" on artist rows | verified | same page |
| An album page titled "Romantic Pop Songs" (album, 2020, various artists) shows "N plays" on each of its tracks, for example "5.8M plays" and "5.5B plays" | verified | page text of the album page, reached from the search page by its title link |
| The album page shows no count for the album as a whole | verified | same album page |
| An artist page shows "N plays" on each row of its top songs, for example "5.5B plays" | verified | page text of `https://music.youtube.com/@elliegouldingofficial`, signed-in profile |
| An artist page shows "N views" on each video row, for example "2.4B views" | verified | same artist page |
| An artist page shows "N views" on each playlist row | verified | same artist page |
| An artist page header shows "N monthly audience" (109M on the page read) | verified as text; what the figure counts is unverified | same artist page |
| The "monthly audience" figure is a count of unique listeners over a rolling window | unverified: the page gives no definition | Would be settled by YouTube Music's own help text on artist audience |
| A "plays" count on a song row is a lifetime total | unverified: the page gives no period label | Would be settled by YouTube's help text, or by two readings of the same count taken days apart |
| A "plays" count matches the API's `viewCount` for the same video | unverified: not compared | Would be settled by reading both for one video, with no sign-in and no request carrying a key |
| The same counts are shown to a signed-out visitor | unverified: the profile was signed in | Would be settled by a visit in a signed-out window |
| The counts are the data the page loads from its own requests | not checked: network requests were not read, by rule | Not in scope; reading them would be a separate question and falls under the terms question in `20261208-1804` |

## Sources

- Search results page for a generic query, signed-in profile: `https://music.youtube.com/search?q=popular+songs`
- Album page titled "Romantic Pop Songs", reached from the search page by its title link (the list identifier is not recorded)
- Artist page: `https://music.youtube.com/@elliegouldingofficial`
- `docs/research/20261208-1804-view-count-local-access.md` (still holds: the terms analysis and the API route)

## Limits of this record

- Three pages were read once each, in a signed-in profile. This is not a survey.
- No song was played, no rating or play control was clicked, and no account was signed into or created.
- Network requests were not read and no internal endpoint was called. The record covers only what the rendered page displays.
- No screenshot was taken. Page text is the evidence for every finding.
- The signed-out case and the meaning of each figure are open. Both need a separate check before R12 or R13 relies on them.

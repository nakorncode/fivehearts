---
id: 20261210-1050-column-sources
created: 2026-12-10T10:50:00+07:00
work_item: 20261210-1050-column-sources
status: current
superseded_by: none
---

# Where can each column of the compact table come from?

## Question

Which pages of YouTube Music hold the title, artist, album link, duration, year and plays of a song,
and which outside sources could fill the gaps? The table rows R29, R12 and R30 wait on it.

## Answer

The page's own element data is enough for title, artist, album link, duration, year and plays, but not
on every page. A column without data stays empty, or is filled from what was seen on another page. A full
release date is not on the page, and no outside source was confirmed to give it without caveats.

| Source on the page | Title, artist | Album link | Duration | Year | Plays or views |
|---|---|---|---|---|---|
| Queue item, song | yes | yes | yes | yes | no |
| Queue item, video | yes | no | yes | no | views and likes |
| Search row, song | yes | yes | no | no | plays |
| Album page row | title; artist may be empty | the page itself | yes | in the page header | plays |
| Playlist row | yes | column present, empty on the one curated playlist read | yes | no | not shown |

Element data: list rows (`ytmusic-responsive-list-item-renderer`) have `data.flexColumns` and
`data.fixedColumns`, with `data.playlistItemData.videoId`. Queue items (`ytmusic-player-queue-item`)
have `data.title`, `data.longBylineText`, `data.lengthText`, `data.videoId` and `data.selected`. A text
run that links to an album has a `browseEndpoint` with page type `MUSIC_PAGE_TYPE_ALBUM` and a
`browseId` that starts with `MPRE`; the page opens at `browse/<browseId>`.

The player page holds the queue in `#side-panel` inside `ytmusic-player-page`. It has a native
Song and Video switch (`ytmusic-av-toggle`).

## Findings

| Finding | State | Source |
|---|---|---|
| Queue song items read "artist, album link, year" and a length | verified | live page read on 2026-12-10, a queue started from one anime song |
| Queue video items read "artist, views, likes" | verified | live page read, a queue started from a video |
| Search song rows show artist, plays and an album link | verified | live page read of a search |
| Album page rows show plays and duration; the header shows the year | verified | live page read of one album |
| Rows of one curated playlist show artist and duration, no album and no plays | verified for that playlist; a user's own playlist was not read | live page read |
| The `ytmusic-av-toggle` element reported `toggle-disabled` and was not visible during the read | verified; the cause is unverified | live page read, signed-in profile |
| MusicBrainz needs no key, allows non-commercial use and about one request a second; it has no play counts | verified | https://musicbrainz.org/doc/MusicBrainz_API/Rate_Limiting and https://musicbrainz.org/doc/About/Data_License |
| MusicBrainz gives a full release date for a given song | unverified | would be settled by querying sample songs |
| The iTunes Search API allows about 20 calls a minute, for promotional use, and does not document a release date key | verified | https://performance-partners.apple.com/search-api |
| Last.fm gives worldwide listeners and play counts | unverified: its pages could not be read; it uses an API key | https://www.last.fm/api |
| The YouTube Data API gives an upload date and a per-video view count, with a key | verified, except the key requirement | https://developers.google.com/youtube/v3/docs/videos |

## Sources

- Live pages of https://music.youtube.com, read on 2026-12-10 in a signed-in profile. A song was opened
  twice and paused at once.
- https://musicbrainz.org/doc/MusicBrainz_API
- https://musicbrainz.org/doc/About/Data_License
- https://performance-partners.apple.com/search-api
- https://developers.google.com/youtube/v3/docs/videos

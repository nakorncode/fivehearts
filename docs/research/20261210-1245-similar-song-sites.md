---
id: 20261210-1245-similar-song-sites
created: 2026-12-10T12:45:00+07:00
work_item: 20261210-1245-similar-links
status: current
superseded_by: none
---

# Which outside sites list similar songs and can be linked to?

## Question

Where a link from a table row should lead. The link column waits on it.

## Answer

Music-Map lists similar artists and was the only page seen to answer. No page fetched listed similar
songs. Last.fm is likely better but refused the fetch.

## Findings

| Finding | State | Source |
|---|---|---|
| Music-Map shows similar artists for `/radwimps` | verified | https://www.music-map.com/radwimps |
| Last.fm track and similar-artist pages exist at `/music/<artist>/_/<track>` and `/+similar` | unverified: HTTP 402 | https://www.last.fm |
| MusicBrainz search is a plain search with no similarity | verified | https://musicbrainz.org/search |
| AnimeThemes search did not apply a query from the URL | verified | https://animethemes.moe/search |
| VocaDB needs JavaScript, and covers Vocaloid only | unverified | https://vocadb.net |
| Chosic, VGMdb and Songs Like X refused the fetch | unverified | their home pages |

## Sources

- https://www.music-map.com/radwimps

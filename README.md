# fivehearts

A personal YouTube Music player built around 1-5 heart ratings in several categories.

Status: planning. Only spike scripts so far. See [docs/research/](docs/research/).

## Goals

- Rate a track from 1 to 5 hearts. 1 means "liked a little", not "disliked". No rating means unrated.
- Keep separate ratings per category (for example `overall`, `slow`, `upbeat`). `overall` is the default. One track can be rated in many categories.
- Browse tracks in a table: filter by category and heart level; sort by hearts, title, artist, custom order and popularity.
- Shuffle and repeat.
- Fall back to YouTube Music autoplay when the queue ends.
- No ads during playback.
- Much lower memory use than the YouTube Music PWA.

## Proposed architecture (not yet confirmed)

A native Rust desktop app with no web view. The reason for the app is that the YouTube Music PWA uses too much memory, and there is no official desktop player.

- **UI**: [Slint](docs/decisions/20261208-1201-slint-ui.md).
- **Playback**: [mpv as a separate process, with the next stream prefetched](docs/decisions/20261208-1226-playback-engine.md).
- **Catalog**: [rustypipe for search and radio, yt-dlp for streams](docs/decisions/20261208-1251-resolver-split.md).
- **Account**: none. Run signed out, so there are no cookies and no account to ban. Ratings are local.

A [spike](docs/research/20261208-1131-signed-out-playback.md) showed that signed-out radio and playback work: mpv used about 40 to 70 MB while playing, against about 394 MB for a clean Edge app window. UI memory is not measured yet.

Risks: YouTube changes can break stream resolution until yt-dlp is updated, and this use is expected to break YouTube's Terms of Service.

Rejected: a browser extension or a WebView2 wrapper around music.youtube.com. Both keep the heavy web page in memory.

## Draft data model

| Entity | Fields |
| --- | --- |
| Track | `videoId`, title, artists, album, duration |
| Category | id, name, order (`overall` is built in) |
| Rating | `videoId`, category id, level 1-5, updated at |
| Custom order | list id, `videoId`, position |
| View snapshot | `videoId`, view count, taken at |

Ratings stay on the local machine and must be exportable as JSON, so a change of host loses nothing.

## Open questions

- Is it enough to import public or unlisted playlists, given that the app runs signed out?
- Should the audio and video versions of one song share a rating?
- Is sync between devices needed?

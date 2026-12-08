# Roadmap

Optional notes on what may come next. Status follows each row's Work and is written by hand.

The product: a userscript for YouTube Music, later a browser extension, that adds 1-5 heart ratings in several categories, sorting and filtering, and keeps YouTube's own features. The native player of R1 to R11 is history and is no longer developed. The phase order is a proposal.

Highest id used: R23

## 1. Remove the main risks

| ID | Item | Work | Status |
|---|---|---|---|
| R1 | Choose the UI toolkit: a 1,000 row table, Thai and Japanese text, memory use | 20261208-1141-ui-toolkit | done |
| R2 | Play a whole queue with no gap, resolving the next track ahead | 20261208-1207-gapless-queue | done |
| R3 | Choose yt-dlp or a Rust client for search, radio and streams | 20261208-1235-stream-resolver | done |

## 2. Play music

| ID | Item | Work | Status |
|---|---|---|---|
| R4 | Search for songs and play them with the usual controls | 20261208-1239-search-and-play | done |
| R5 | Add tracks to a local library, also by importing a public or unlisted playlist | 20261208-1307-library | done |
| R6 | Shuffle and repeat | 20261208-1325-shuffle-repeat | done |
| R7 | Continue with YouTube Music radio when the list ends | 20261208-1334-radio | done |

## 3. Hearts

| ID | Item | Work | Status |
|---|---|---|---|
| R8 | Give a track 1-5 hearts in `overall`, and raise, lower or clear it at any time | 20261208-1342-hearts | done |
| R9 | Create heart categories and rate one track in several of them | 20261208-1353-categories | done |
| R10 | Table of tracks: filter by category and heart level, then play the result | 20261208-1401-filter | done |
| R11 | Sort the table by hearts, title, artist or a custom order | 20261208-1409-sort | done |

## 4. Userscript on YouTube Music

| ID | Item | Work | Status |
|---|---|---|---|
| R18 | Userscript that runs on music.youtube.com and shows 1-5 hearts for the current track | 20261208-1512-userscript-current-hearts | done |
| R19 | Show the hearts on each track in YouTube Music's own lists: playlist, queue and search results, saved locally | 20261208-1518-userscript-list-hearts | done |
| R20 | Heart categories: `overall` plus named ones, one track rated in several | 20261208-1532-userscript-categories | done |
| R21 | Sort and filter a list on the page by hearts, title, artist or custom order | 20261208-1534-userscript-sort-filter | done |
| R22 | Play the sorted or filtered list through YouTube Music's own queue | none | not started |
| R23 | Package as a Chrome and Edge extension once the userscript works | 20261208-1544-userscript-extension-package | specified |

## 5. Popularity and daily use

| ID | Item | Work | Status |
|---|---|---|---|
| R12 | Sort by worldwide popularity of all time | none | not started |
| R13 | Sort by worldwide popularity this month | none | not started |
| R15 | Export and import ratings as a backup | none | not started |

## Later

| ID | Item | Work | Status |
|---|---|---|---|
| R17 | Sync ratings between devices | deferred | deferred |

## Not doing

| ID | Item | Work | Status |
|---|---|---|---|
| R14 | Media keys and the Windows now-playing panel | dropped | dropped |
| R16 | Install the native app and keep the stream resolver up to date | dropped | dropped |

## Notes

### R1

Check how each toolkit shapes Thai vowels and tone marks. This is a known weak point in some of them.

### R5

The app runs signed out, so private playlists and Liked songs cannot be read. Set a playlist to unlisted to import it.

### R7

The spike showed that radio works signed out. See [research](research/20261208-1131-signed-out-playback.md).

### R10

A filter on one category acts like a playlist ordered by how much each track is liked.

### R12

Uses the video view count. See [research](research/20261208-1138-popularity-data.md).

### R13

No source was found. The app would store view counts over time and compare them, so it works only 30 days after collection starts.

### R14

Native player only. Dropped with the change of direction. Revisit only if the native player returns.

### R16

Native player only. Dropped with the change of direction. The browser installs the extension; packaging is R23.

### R18

Proposal for the new direction, taken up again after being dropped. It follows the research in [extension or native](research/20261208-1502-extension-or-native.md). The owner chose this direction on 2026-12-08.

### R19

Keep YouTube's own features as they are: Home, Explore, Mix for you and autoplay are not replaced.

### R22

Set aside: branch `loom/20261208-1543-userscript-queue-playback`. Blocked: the player's `loadPlaylist` did not switch songs, and the row menu route needs the owner to decide whether to clear the current queue (its songs are lost) or append the sorted list to its end.

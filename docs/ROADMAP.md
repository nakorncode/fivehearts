# Roadmap

Optional notes on what may come next. Status follows each row's Work and is written by hand.

The product: a native Rust desktop player for YouTube Music with low memory use, no ads, and 1-5 heart ratings in several categories. The phase order is a proposal.

Highest id used: R18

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
| R11 | Sort the table by hearts, title, artist or a custom order | 20261208-1409-sort | in progress |

## 4. Popularity and daily use

| ID | Item | Work | Status |
|---|---|---|---|
| R12 | Sort by worldwide popularity of all time | none | not started |
| R13 | Sort by worldwide popularity this month | none | not started |
| R14 | Media keys and the Windows now-playing panel | none | not started |
| R15 | Export and import ratings as a backup | none | not started |
| R16 | Install the app and keep the stream resolver up to date | none | not started |

## Later

| ID | Item | Work | Status |
|---|---|---|---|
| R17 | Sync ratings between devices | deferred | deferred |

## Not doing

| ID | Item | Work | Status |
|---|---|---|---|
| R18 | A browser extension, userscript or web view around music.youtube.com | dropped | dropped |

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

### R18

The owner wants low memory use, and these keep the web page loaded. Take it up again if native playback stops working.

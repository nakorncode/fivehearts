# Roadmap

Optional notes on what may come next. Status follows each row's Work and is written by hand.

The product: a userscript for YouTube Music, later a browser extension, that adds 1-5 heart ratings in several categories, sorting and filtering, and keeps YouTube's own features. The native player of R1 to R11 is history and is no longer developed. The phase order is a proposal.

Highest id used: R26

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
| R22 | Play the sorted or filtered list next, in its order, through YouTube Music's own queue, without clearing the queue | 20261208-1543-userscript-queue-playback | specified |
| R15 | Export and import the ratings kept in localStorage as one JSON file | 20261208-1604-userscript-ratings-export | done |
| R23 | Package as a Chrome and Edge extension once the userscript works | 20261208-1544-userscript-extension-package | done |
| R25 | Close the userscript debts from R19 to R21: a double-click on a heart, the panel over the queue, keyboard focus, two tabs overwriting each other, and rows re-rendered out of order | 20261208-1610-userscript-debts | done |
| R26 | Check the hearts on album, artist and home pages, which were not tried | 20261208-1735-userscript-page-hearts | done |

## Later

| ID | Item | Work | Status |
|---|---|---|---|
| R12 | Sort by worldwide popularity of all time | deferred | deferred |
| R13 | Sort by worldwide popularity this month | deferred | deferred |
| R17 | Sync ratings between devices | deferred | deferred |

## Not doing

| ID | Item | Work | Status |
|---|---|---|---|
| R14 | Media keys and the Windows now-playing panel | dropped | dropped |
| R16 | Install the native app and keep the stream resolver up to date | dropped | dropped |
| R24 | Block ads in the player | dropped | dropped |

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

Waiting for a source on the YouTube Music page. The native research used the yt-dlp view count, which the userscript does not use. See [research](research/20261208-1138-popularity-data.md).

### R13

No source was found. The app would store view counts over time and compare them, so it works only 30 days after collection starts. Waits like R12.

### R14

Native player only. Dropped with the change of direction. Revisit only if the native player returns.

### R15

Ratings are kept only in the browser's localStorage, so clearing the site's data loses them. The stored shape already fits an export (R18 D2).

### R16

Native player only. Dropped with the change of direction. The browser installs the extension; packaging is R23.

### R18

Done. The owner chose this direction on 2026-12-08, following the research in [extension or native](research/20261208-1502-extension-or-native.md).

### R19

Keep YouTube's own features as they are: Home, Explore, Mix for you and autoplay are not replaced.

### R22

Set aside: branch `loom/20261208-1543-userscript-queue-playback`, with a work-in-progress commit. Blocked: the first "Add to queue" starts playback when nothing plays, which changes the page and loses the first queued song. The owner must choose: start the first shown song first, or accept that the queue is rebuilt.

### R24

Dropped by the owner on 2026-12-08: the goal of no ads is removed. The policy research is in [playback approaches](research/20261208-1137-playback-approaches.md).

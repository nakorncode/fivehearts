# Roadmap

Optional notes on what may come next. Status follows each row's Work and is written by hand.

The product: a browser extension for YouTube Music that keeps 1-5 hearts in several categories and plays songs chosen by them, as [the vision](VISION.md) says. The vision was narrowed on 2026-12-11: phases 1 to 7 are history, and several of their features are removed by R37. The release phase stays last.

Highest id used: R44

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
| R22 | Play the sorted or filtered list next, in its order, through YouTube Music's own queue, without clearing the queue | 20261208-1543-userscript-queue-playback | done |
| R15 | Export and import the ratings kept in localStorage as one JSON file | 20261208-1604-userscript-ratings-export | done |
| R23 | Package as a Chrome and Edge extension once the userscript works | 20261208-1544-userscript-extension-package | done |
| R25 | Close the userscript debts from R19 to R21: a double-click on a heart, the panel over the queue, keyboard focus, two tabs overwriting each other, and rows re-rendered out of order | 20261208-1610-userscript-debts | done |
| R26 | Check the hearts on album, artist and home pages, which were not tried | 20261208-1735-userscript-page-hearts | done |

## 5. Compact view

| ID | Item | Work | Status |
|---|---|---|---|
| R28 | Find where each table column can come from (plays, release year or date, album link): what the queue, playlist, search and album pages show, and which outside sources could fill the gaps | 20261210-1050-column-sources | done |
| R29 | Classic and compact tabs, with a table of the current queue or playlist: title, artist, album link, duration and hearts, with sort, filter and play | 20261210-1100-compact-view | done |
| R12 | Plays column, and sort by it | 20261210-1115-plays-column | done |
| R30 | Release year or date column | 20261210-1125-release-year | done |
| R31 | Table of all songs the user has rated | 20261210-1135-rated-songs | done |

## 6. Hearts and data

| ID | Item | Work | Status |
|---|---|---|---|
| R32 | Remove heart categories, and suggest preset categories at first start | 20261210-1150-categories-presets | done |
| R17 | Back up and sync ratings and settings between devices | 20261210-1210-browser-sync | done |

## 7. Extras

| ID | Item | Work | Status |
|---|---|---|---|
| R34 | Find outside services that list similar songs well, and link to them from a table row | 20261210-1245-similar-links | done |
| R35 | Keep playing past the "still listening?" dialog | 20261210-1305-keep-playing | done |

## 8. Hearts only

| ID | Item | Work | Status |
|---|---|---|---|
| R37 | Remove everything but hearts, categories, backup and sync: the compact view, song columns, similar links, keep playing, list sort and filter, Queue shown, the preset box and all Rust code | 20261211-0930-hearts-only | done |
| R38 | A floating logo button with a menu: choose the active category, create, rename and delete categories, export, import and sync | 20261211-1000-float-menu | done |
| R39 | Remember when a song was loved, kept through export, import and sync | 20261211-1030-loved-date | done |
| R40 | Browse in the menu: category, lowest and highest hearts, sort by song, album, artist, date loved or shuffle, then fetch and play as the queue | 20261211-1100-browse-and-play | done |
| R41 | Plainer labels: Browse becomes Play by hearts; Overall shown with a capital; Between and Exactly tabs for hearts; sort by Shuffle (default), Song name A–Z, Album name A–Z, Artist name A–Z or Recently loved first; the active category shown on the floating button | 20261211-0920-plain-labels | done |
| R42 | Keep song title, artist and album on this device only, never synced | 20261211-0922-local-details | done |
| R43 | Song table in a near full-screen dialog: hearts per category, row checkboxes, Play selected (N) or Play all matching (N) | 20261211-0926-song-table | done |
| R44 | Handle a full localStorage when saving | none | not started |

## 9. Release (always last)

| ID | Item | Work | Status |
|---|---|---|---|
| R33 | Check everything on the live site and publish to the Chrome Web Store | none | not started |

## Orders

| ID | Item | Work | Status |
|---|---|---|---|
| R27 | Move the extension to TypeScript with a build, tests, CI and a Chrome Web Store package and publish workflow | 20261210-0945-extension-typescript | done |

## Not doing

| ID | Item | Work | Status |
|---|---|---|---|
| R14 | Media keys and the Windows now-playing panel | dropped | dropped |
| R16 | Install the native app and keep the stream resolver up to date | dropped | dropped |
| R24 | Block ads in the player | dropped | dropped |
| R36 | Switch between song and video mode, if possible without getting around Premium | dropped | dropped |

## Notes

### R1

Check how each toolkit shapes Thai vowels and tone marks. This is a known weak point in some of them.

### R5

The app runs signed out, so private playlists and Liked songs cannot be read. Set a playlist to unlisted to import it.

### R7

The spike showed that radio works signed out. See [research](research/20261208-1131-signed-out-playback.md).

### R10

A filter on one category acts like a playlist ordered by how much each track is liked.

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

### R24

Dropped by the owner on 2026-12-08: the goal of no ads is removed. The policy research is in [playback approaches](research/20261208-1137-playback-approaches.md).

### R12

The page shows a rounded "N plays" figure, a count of plays and not of listeners. It was seen in search, album and artist lists; R28 checks the others. The owner accepted reading it on 2026-12-08, and the terms question stays open ([research](research/20261208-1804-view-count-local-access.md)).

### R17

Comes before the release (owner, 2026-12-10). Candidates: a file the user keeps, the user's own Google Drive, a free hosted service. See [research](research/20261208-1734-sync-storage-options.md).

### R28

The owner asked to study outside sources too (2026-12-10). Showing outside data would change the first-version constraint in the vision.

### R29

Native browser elements are fine. Make it work first and style it later (owner, 2026-12-10).

### R31

Only a song id and its hearts are stored today, so title, artist and album must be saved from now on.

### R33

Not urgent. It waits until the other work is finished (owner, 2026-12-10). New rows go in earlier phases. Steps: [STORE.md](../extension/STORE.md).

### R34

The owner listens to anime songs, where one group of songs is split across many singer units, and YouTube Music lists miss some. The extension only links out.

### R36

Dropped for now by the owner on 2026-12-10. The app disables and hides its own song/video switch on the browser looked at, and the vision rules out forcing it. The research is kept on branch loom/20261210-1320-song-video-mode.

### R37

Hearts already given must stay readable. Hearts stay on the player bar and on the page's lists.

### R38

A placeholder logo is enough at first (owner, 2026-12-11). `overall` cannot be renamed or deleted.

### R39

Ratings given before this have no date and sort last. Assumed: the date is when the song first got hearts in that category.

### R40

The route is in [research](research/20261211-0900-play-rated-list.md): it replaces the queue and creates no playlist in the account. Still to check: whether the app's queue entries name the album, and what plays after the last song.

### R41

The stored category stays `overall` in lower case; only the label is capitalised. Exports and synced data keep their key, so nothing splits.

### R42

Open: store on this device only, or fetch the details when the table opens. Proposed: this device only. The sync quota is 100 KB in total, and the details would not fit with the ratings for about 1,000 songs (estimate, not measured).

### R43

Waits for R42. A library can hold over 1,000 songs, so the table needs paging or virtual scrolling.

### R44

Found in the interview of R42 (plan step 2). The saves in `extension/src/library.ts` and `extension/src/details.ts` call `localStorage.setItem` without a quota handler, and the callers were not read. How the owner is told of a failed save is not decided yet. Detail belongs in the item's interview.

# Roadmap

Optional notes on what may come next. Status follows each row's Work and is written by hand.

The product: a browser extension for YouTube Music that keeps 1-5 hearts in several categories and plays songs chosen by them, as [the vision](VISION.md) says. The vision was narrowed on 2026-12-11: phases 1 to 7 are history, and several of their features are removed by R37. The release phase stays last.

Highest id used: R56

## 5. Compact view

| ID | Item | Work | Status |
|---|---|---|---|
| R12 | Plays column, and sort by it | 20261210-1115-plays-column | done |

## 6. Sync

| ID | Item | Work | Status |
|---|---|---|---|
| R56 | Sync all settings and saved songs between the owner's browsers, through a hosted account service | none | not started |

## 7. Extras

| ID | Item | Work | Status |
|---|---|---|---|
| R34 | Find outside services that list similar songs well, and link to them from a table row | 20261210-1245-similar-links | done |

## 8. Hearts only

| ID | Item | Work | Status |
|---|---|---|---|
| R38 | A floating logo button with a menu: choose the active category, create, rename and delete categories, export, import and sync | 20261211-1000-float-menu | done |
| R39 | Remember when a song was loved, kept through export, import and sync | 20261211-1030-loved-date | done |
| R40 | Browse in the menu: category, lowest and highest hearts, sort by song, album, artist, date loved or shuffle, then fetch and play as the queue | 20261211-1100-browse-and-play | done |
| R42 | Keep song title, artist and album on this device only, never synced | 20261211-0922-local-details | done |
| R44 | Handle a full localStorage when saving | 20261211-1537-storage-refused | done |
| R45 | Replace Play by hearts with a sortable song table: sort, filter, play selected, play all matching, and play all matching shuffled | 20261211-1554-song-datatable | done |
| R46 | Make categories.test flush after a change, then drop the synchronous paint in menu.ts | 20261212-0954-menu-async-render | done |
| R47 | Count plays on this device for every song, show them in the song table with the last play time, and add a reset for the total views | 20261212-1300-play-history | done |

## Song table

| ID | Item | Work | Status |
|---|---|---|---|
| R48 | Link the song title to its YouTube Music watch page, and the artist and album to a YouTube Music search by name | 20261212-1802-song-table-links | done |
| R49 | Make All the default category in the song table, and count hearts from every category | 20261212-1805-table-all-category | done |
| R50 | Set a song's hearts directly on its table row | 20261212-1809-table-row-hearts | done |
| R51 | Show a sort arrow on the sorted column, with its direction | 20261212-1814-table-sort-arrows | done |
| R52 | Rename the Plays here and Last played here headers to Total played and Last played; the data stays on this device | 20261212-1825-table-header-names | done |
| R53 | Full table mode with small album art; the current table stays as the compact mode | none | not started |
| R54 | Polish the UI with the installed frontend-design skill | 20261214-0634-ui-polish | done |
| R55 | Rename the "on this page" wording and allOnPage in extension/src/table-rows.ts, since the table has no pages | 20261212-1829-table-shown-wording | done |

## 9. Release (always last)

| ID | Item | Work | Status |
|---|---|---|---|
| R33 | Check everything on the live site and publish to the Chrome Web Store | none | deferred |

## Not doing

| ID | Item | Work | Status |
|---|---|---|---|
| R14 | Media keys and the Windows now-playing panel | dropped | dropped |
| R16 | Install the native app and keep the stream resolver up to date | dropped | dropped |
| R24 | Block ads in the player | dropped | dropped |
| R36 | Switch between song and video mode, if possible without getting around Premium | dropped | dropped |

## Notes

### R12

The page shows a rounded "N plays" figure, a count of plays and not of listeners. It was seen in search, album and artist lists; the other pages were not checked. The owner accepted reading it on 2026-12-08, and the terms question stays open ([research](research/20261208-1804-view-count-local-access.md)).

### R14

Native player only. Dropped with the change of direction. Revisit only if the native player returns.

### R16

Native player only. Dropped with the change of direction. The browser installs the extension, and the packaging is done.

### R24

Dropped by the owner on 2026-12-08: the goal of no ads is removed. The policy research is in [playback approaches](research/20261208-1137-playback-approaches.md).

### R33

Not urgent. It waits until the other work is finished (owner, 2026-12-10). New rows go in earlier phases. Steps: [STORE.md](../extension/STORE.md).

Deferred by the owner on 2026-12-14: the extension is used mainly by the owner for now, so publishing waits.

### R34

The owner listens to anime songs, where one group of songs is split across many singer units, and YouTube Music lists miss some. The extension only links out. The owner asked to study outside sources too (2026-12-10). Showing outside data would change the first-version constraint in the vision.

### R36

Dropped for now by the owner on 2026-12-10. The app disables and hides its own song/video switch on the browser looked at, and the vision rules out forcing it. The research is kept on branch loom/20261210-1320-song-video-mode.

### R38

A placeholder logo is enough at first (owner, 2026-12-11). `overall` cannot be renamed or deleted.

### R39

Ratings given before this have no date and sort last. Assumed: the date is when the song first got hearts in that category.

### R40

The route is in [research](research/20261211-0900-play-rated-list.md): it replaces the queue and creates no playlist in the account. Still to check: whether the app's queue entries name the album, and what plays after the last song.

### R42

Open: store on this device only, or fetch the details when the table opens. Proposed: this device only. The sync quota is 100 KB in total, and the details would not fit with the ratings for about 1,000 songs (estimate, not measured).

### R44

Found in the interview of R42 (plan step 2). The saves in `extension/src/library.ts` and `extension/src/details.ts` call `localStorage.setItem` without a quota handler, and the callers were not read. How the owner is told of a failed save is not decided yet. Detail belongs in the item's interview.

### R46

Kept from `20261211-1734-ui-framework` (review F2). `extension/test/categories.test.ts` belongs to no task of that item and reads the menu panel right after a change, so `paint()` in `extension/src/menu.ts` renders synchronously. The test would flush instead, and the synchronous paint would go.

### R48

Artist and album have no ids stored, so they link to a search by name. A link to the artist or album page would need the ids, which the extension does not keep today (assumption).

### R53

The album art source is not known. The page's queue data may hold a thumbnail; check that first, with a research record, before the table changes.

Set aside: loom/20261212-1828-table-album-art. Blocked: the album art source for a song outside the queue is unverified; the owner must capture one queue response in their own browser (see docs/research/20261212-1828-album-art-source.md). R54 waits for this row, since both change the song table.

### R56

Browser sync was removed on 2026-12-12 ([remove record](work/20261212-1712-remove-browser-sync/spec.md)), so only the ratings export and import carry data between browsers. Open: which hosted service keeps the data, and whether a sign-in is needed. The earlier options are in [research](research/20261212-1624-third-party-sync-options.md) and [gist research](research/20261212-1708-github-gist-sync-store.md).

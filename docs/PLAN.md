# Plan

What may come next. A row here is no promise. Earlier documents call these rows `R<n>`; the number is the
same.

The product: a browser extension for YouTube Music that keeps 1-5 hearts in several categories and plays songs chosen by them, as [the goal](GOAL.md) says. The vision was narrowed on 2026-12-11: phases 1 to 7 are history, and several of their features are removed by P37. The release phase stays last.

Highest id used: P59

Status: ⬜ todo · ⏳ doing · ✅ done · 🔴 blocked · 💤 later · 🗑️ dropped

## 5. Compact view

| ID | Status | Item | Work |
|---|---|---|---|
| P12 | ✅ done | Plays column, and sort by it | 20261210-1115-plays-column |

## 6. Sync

| ID | Status | Item | Work |
|---|---|---|---|
| P56 | ⏳ doing | Sync all settings and saved songs between the owner's browsers, through a hosted account service | 20261215-1614-cloud-save-sync |
| P57 | ✅ done | Cloud save follow-ups: a tab that edits while another tab pushes can leave its change unpushed until the next edit; a corrupt cloud copy cannot be replaced from the page; a push at page close may not reach the worker; a saved database address that is not on upstash.io shows "sync is off" with no reason | 20261216-0915-cloud-save-follow-ups |

## 7. Extras

| ID | Status | Item | Work |
|---|---|---|---|
| P34 | ✅ done | Find outside services that list similar songs well, and link to them from a table row | 20261210-1245-similar-links |

## 8. Hearts only

| ID | Status | Item | Work |
|---|---|---|---|
| P38 | ✅ done | A floating logo button with a menu: choose the active category, create, rename and delete categories, export, import and sync | 20261211-1000-float-menu |
| P39 | ✅ done | Remember when a song was loved, kept through export, import and sync | 20261211-1030-loved-date |
| P40 | ✅ done | Browse in the menu: category, lowest and highest hearts, sort by song, album, artist, date loved or shuffle, then fetch and play as the queue | 20261211-1100-browse-and-play |
| P42 | ✅ done | Keep song title, artist and album on this device only, never synced | 20261211-0922-local-details |
| P44 | ✅ done | Handle a full localStorage when saving | 20261211-1537-storage-refused |
| P45 | ✅ done | Replace Play by hearts with a sortable song table: sort, filter, play selected, play all matching, and play all matching shuffled | 20261211-1554-song-datatable |
| P46 | ✅ done | Make categories.test flush after a change, then drop the synchronous paint in menu.ts | 20261212-0954-menu-async-render |
| P47 | ✅ done | Count plays on this device for every song, show them in the song table with the last play time, and add a reset for the total views | 20261212-1300-play-history |

## Song table

| ID | Status | Item | Work |
|---|---|---|---|
| P48 | ✅ done | Link the song title to its YouTube Music watch page, and the artist and album to a YouTube Music search by name | 20261212-1802-song-table-links |
| P49 | ✅ done | Make All the default category in the song table, and count hearts from every category | 20261212-1805-table-all-category |
| P50 | ✅ done | Set a song's hearts directly on its table row | 20261212-1809-table-row-hearts |
| P51 | ✅ done | Show a sort arrow on the sorted column, with its direction | 20261212-1814-table-sort-arrows |
| P52 | ✅ done | Rename the Plays here and Last played here headers to Total played and Last played; the data stays on this device | 20261212-1825-table-header-names |
| P53 | 🔴 blocked | Full table mode with small album art; the current table stays as the compact mode | 20261212-1828-table-album-art |
| P54 | ✅ done | Polish the UI with the installed frontend-design skill | 20261214-0634-ui-polish |
| P55 | ✅ done | Rename the "on this page" wording and allOnPage in extension/src/table-rows.ts, since the table has no pages | 20261212-1829-table-shown-wording |
| P58 | ✅ done | Resize the song table columns by dragging, with default widths, and remember them | 20261217-1405-table-widths-and-detail-cache |
| P59 | ✅ done | Do not ask YouTube Music again on every table open for titles it already answered or cannot give | 20261217-1405-table-widths-and-detail-cache |

## 9. Release (always last)

| ID | Status | Item | Work |
|---|---|---|---|
| P33 | 💤 later | Check everything on the live site and publish to the Chrome Web Store | - |

## Not doing

| ID | Status | Item | Work |
|---|---|---|---|
| P14 | 🗑️ dropped | Media keys and the Windows now-playing panel | - |
| P16 | 🗑️ dropped | Install the native app and keep the stream resolver up to date | - |
| P24 | 🗑️ dropped | Block ads in the player | - |
| P36 | 🗑️ dropped | Switch between song and video mode, if possible without getting around Premium | - |

## Notes

### P12

The page shows a rounded "N plays" figure, a count of plays and not of listeners. It was seen in search, album and artist lists; the other pages were not checked. The owner accepted reading it on 2026-12-08, and the terms question stays open ([research](research/20261208-1804-view-count-local-access.md)).

### P14

Native player only. Dropped with the change of direction. Revisit only if the native player returns.

### P16

Native player only. Dropped with the change of direction. The browser installs the extension, and the packaging is done.

### P24

Dropped by the owner on 2026-12-08: the goal of no ads is removed. The policy research is in [playback approaches](research/20261208-1137-playback-approaches.md).

### P33

Not urgent. It waits until the other work is finished (owner, 2026-12-10). New rows go in earlier phases. Steps: [STORE.md](../extension/STORE.md).

Deferred by the owner on 2026-12-14: the extension is used mainly by the owner for now, so publishing waits.

### P34

The owner listens to anime songs, where one group of songs is split across many singer units, and YouTube Music lists miss some. The extension only links out. The owner asked to study outside sources too (2026-12-10). Showing outside data would change the first-version constraint in the vision.

### P36

Dropped for now by the owner on 2026-12-10. The app disables and hides its own song/video switch on the browser looked at, and the vision rules out forcing it. The research is kept on branch loom/20261210-1320-song-video-mode.

### P38

A placeholder logo is enough at first (owner, 2026-12-11). `overall` cannot be renamed or deleted.

### P39

Ratings given before this have no date and sort last. Assumed: the date is when the song first got hearts in that category.

### P40

The route is in [research](research/20261211-0900-play-rated-list.md): it replaces the queue and creates no playlist in the account. Still to check: whether the app's queue entries name the album, and what plays after the last song.

### P42

Open: store on this device only, or fetch the details when the table opens. Proposed: this device only. The sync quota is 100 KB in total, and the details would not fit with the ratings for about 1,000 songs (estimate, not measured).

### P44

Found in the interview of P42 (plan step 2). The saves in `extension/src/library.ts` and `extension/src/details.ts` call `localStorage.setItem` without a quota handler, and the callers were not read. How the owner is told of a failed save is not decided yet. Detail belongs in the item's interview.

### P46

Kept from `20261211-1734-ui-framework` (review F2). `extension/test/categories.test.ts` belongs to no task of that item and reads the menu panel right after a change, so `paint()` in `extension/src/menu.ts` renders synchronously. The test would flush instead, and the synchronous paint would go.

### P48

Artist and album have no ids stored, so they link to a search by name. A link to the artist or album page would need the ids, which the extension does not keep today (assumption).

### P53

The album art source is not known. The page's queue data may hold a thumbnail; check that first, with a research record, before the table changes.

Blocked, with its work in `docs/work/20261212-1828-table-album-art.md` and its branch `loom/20261212-1828-table-album-art`: the album art source for a song outside the queue is unverified; the owner must capture one queue response in their own browser (see docs/research/20261212-1828-album-art-source.md). P54 waits for this row, since both change the song table.

### P56

Browser sync was removed on 2026-12-12 ([remove record](work/20261212-1712-remove-browser-sync/spec.md)), so only the ratings export and import carry data between browsers. Open: which hosted service keeps the data, and whether a sign-in is needed. The earlier options are in [research](research/20261212-1624-third-party-sync-options.md) and [gist research](research/20261212-1708-github-gist-sync-store.md).

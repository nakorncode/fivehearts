---
work_item: 20261211-0922-local-details
created: 2026-12-11T12:30+07:00
---

# Interview: where the ratings and song details are kept and synced

Reopens decision D1 of this work item (proposed by assistant): the title, artist and album are kept on
this device only, never synced. The work is already merged, so an answer that changes it needs its own row.
The question also covers the sync route for the ratings, because a larger library depends on it.

## Facts

| Fact | State | Source |
|---|---|---|
| The sync store holds 102,400 bytes in all and 8,192 per item | verified | extension/src/sync.ts:4; docs/research/20261210-1210-extension-sync-storage.md |
| The library alone takes 73,224 bytes of JSON for 1,000 songs with hearts and loved dates, in one category | verified | measured 2026-12-11 with synthetic songs |
| The details of 1,000 songs take about 110,000 bytes of JSON with sample text lengths | verified for the sample; the owner's real text lengths are unverified | measured 2026-12-11 with synthetic songs |
| The sync route decision keeps song details on each device and limits the synced library to about 100 KB | verified | docs/decisions/20261210-1210-sync-route.md |
| The vision says: no server of its own and no running cost | verified | docs/VISION.md, Constraints |
| The details are kept in the browser's local storage under their own key | verified | extension/src/details.ts:4, extension/src/page.ts:50 |
| Google Drive's hidden app folder holds only one app's files, in the scope drive.appdata | verified | docs/research/20261208-1734-sync-storage-options.md |
| Google may need an app review before a public extension can use the Drive scope | unverified | would be settled by Google's OAuth scope verification page |
| A hosted database or public bucket needs a server of ours, or holds data for every user | verified | docs/research/20261208-1734-sync-storage-options.md; docs/decisions/20261210-1210-sync-route.md |
| chrome.storage.sync has no fee for the owner or the user | unverified | the research record does not state it; would be settled by Chrome's storage documentation |
| A compact encoding of the ratings would fit more songs in the same space | unverified | would be settled by measuring a compact format |
| The table already asks the page's own queue for the titles of untitled rows on the visible page, through fetchEntries | verified | extension/src/table-dialog.ts:178-195; extension/src/page.ts:270-281; extension/src/play.ts:186 (music/get_queue) |
| Titles fetched this way are saved on the device, and never leave it | verified | extension/src/page.ts:125 (rememberDetails), extension/src/details.ts:52 |
| The extension has no runtime dependencies; the build bundles only its own code | verified | extension/package.json has no dependencies block |
| The only browser storage the code uses is localStorage, plus chrome.storage.sync through the relay | verified | extension/src/page.ts:50; extension/src/bridge.ts |
| localStorage holds up to 5 MiB per origin. The same page also says 10 MiB; the conflict is unresolved | verified for 5 MiB; the 10 MiB figure is unresolved | https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria |
| localStorage counts characters or bytes | unverified | would be settled by the Web Storage spec text or a local test |
| Derived: about 28,000 songs fit 5 MiB, at 183 bytes a song (73 KB library plus 110 KB details per 1,000 songs) | unverified: built from synthetic sizes | derived from the two measured rows above |
| IndexedDB in Chromium: an origin may use up to 60% of the disk. The same page also says 80% of the total disk; the conflict is unresolved | verified with a conflict; medium confidence | https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria |
| Best-effort IndexedDB data can be evicted under pressure. Persistent data is evicted only when the user chooses, and navigator.storage.persist() requests it | verified | same MDN page |
| chrome.storage.local holds 10 MB by default; the unlimitedStorage permission removes the limit | verified | https://developer.chrome.com/docs/extensions/reference/api/storage |
| A MAIN-world content script is subject to the page's CSP. The ISOLATED world uses the extension's own CSP, which allows wasm-unsafe-eval | verified for MAIN; the ISOLATED part is implied | https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts |
| WebAssembly fails to compile in the MAIN world on music.youtube.com | unverified: the page's CSP header was not read | would be settled by reading the response headers of music.youtube.com, or a local test page |
| sql.js and wa-sqlite are MIT licensed; SQLite itself is public domain | verified | https://github.com/sql-js/sql.js ; https://github.com/rhashimoto/wa-sqlite |
| WASM file sizes of sql.js and wa-sqlite, and the minified and gzip size of Dexie.js | unverified: the npm pages returned HTTP 403 | would be settled by building a test bundle and measuring it |
| Dexie.js is Apache-2.0 | verified | https://github.com/dfahlander/Dexie.js |
| The code calls localStorage.setItem without a quota error handler in the files searched; the callers were not read | verified for the search | extension/src/library.ts:78, extension/src/details.ts:52 |
| The local engine does not change the sync store's 100 KB limit | verified | extension/src/sync.ts:4; docs/decisions/20261210-1210-sync-route.md |
| The queue data gives title, artist and album, which the app reads | verified | extension/src/songs.ts:34-47 |
| Play by hearts saves the titles it fetches on the device | verified | extension/src/page.ts:125, 302 |
| The owner's library size and average name length | unverified | would be settled by counting the owner's ratings and names |

## Rounds

### Round 1

❓ **Q1** - **Keep the song details on this device only, as now?**

Already settled by the sync route decision: song details stay on each device. Asked again only so the owner can
confirm it, since this work item proposed it.

- **A:** Keep on this device only (as now)
- **B:** Sync the artist only, and keep title and album here
- **C:** Keep all three fields in another store, outside the sync store

Recommend: A, which the sync route decision already records.

### Answer

Owner: A. Also: "find a way to sync song data, maybe by fetching through the browser when a song is not
found." Translated from Thai. The owner's follow-up is a new open question (Q4 in round 3).

### Round 2

❓ **Q2** - **Keep the browser's sync store for the ratings, and export by hand past its limit?**

The sync route decision picked the browser's sync store, with no server and no cost, and it allows about 100 KB.
At 1,000 songs with hearts only it takes 73 KB, so roughly 1,300 songs fit, and fewer when a song is rated in
several categories. Choose whether to keep the store and export the file by hand past the limit, to shrink the
data so more fits, to sync through the owner's Google Drive, or to use a hosted service.

- **A:** Keep the browser's sync store; export the file by hand past the limit
  - Purpose: keep the route the decision chose.
  - Pros: already built; no sign-in; the file export already works.
  - Cons / risk: a library above about 1,300 songs, or with several categories, cannot sync fully; the owner moves the file by hand.
- **B:** Keep the browser's sync store, with a more compact form of the ratings
  - Purpose: fit a larger library in the same 100 KB.
  - Pros: no new service; no sign-in.
  - Cons / risk: the gain is unmeasured; the limit stays; the format is harder to read and change.
- **C:** Sync through the owner's Google Drive, in its hidden app folder, after a Google sign-in
  - Purpose: a store of far more than 100 KB.
  - Pros: 15 GB per account, shared with Gmail and Photos; the folder is hidden from other apps.
  - Cons / risk: needs an OAuth client the owner creates; Google may need an app review before public use (unverified); the decision must be rewritten; the data sits in the owner's Google account, not the browser's.
- **D:** Sync through a hosted database or storage, such as Supabase, Cloudflare R2 or Firebase
  - Purpose: a store of our own with room for more songs.
  - Pros: capacity well above 100 KB.
  - Cons / risk: needs a server of ours or a public bucket, which the vision rules out; a hosted database would hold every user's listening data; free tiers change or pause (unverified).

➡️ **Recommend: A** - the decision and the vision rule out a server (D); Drive (C) needs an owner-made OAuth client
and possibly a Google review; B's gain is unmeasured. A keeps the route that already works, and the file export covers
libraries past the limit. It gives up automatic sync for them.

### Answer

Owner: A.

### Round 3

Settled so far: D1 (round 1) song details stay on this device, and the owner asked for a way to fill them.
D2 (round 2) keep the sync store for hearts, and export by hand past its limit. Codes in this round: A to D
for Q3, A to C for Q4.

❓ **Q3** - **Keep the library as one JSON string in localStorage?**

The library is one JSON string, about 73 KB per 1,000 songs with hearts only (synthetic measure). localStorage
holds about 5 MiB per origin (verified; the same page also says 10 MiB, unresolved). The engine does not change
the sync store, which stays at 100 KB, so a new engine helps only local size and queries. Choose whether to keep
JSON, move to IndexedDB, or add SQLite or Dexie.

- **A:** Keep one JSON string in localStorage (as now)
  - Purpose: keep what works.
  - Pros: built and tested; no dependency; the table sorts in memory.
  - Cons / risk: each change rewrites the whole string; a save past the limit has no handler in the code searched; the limit may come at tens of thousands of songs (derived, unverified).
- **B:** IndexedDB, one record per song, with the native API
  - Purpose: more room, and a write for each changed song.
  - Pros: no dependency; a larger quota (up to 60% of disk, medium confidence); persistent storage can be requested.
  - Cons / risk: an async rewrite of the library, details and sync base; best-effort data can be evicted unless persistence is granted.
- **C:** SQLite in WebAssembly (sql.js or wa-sqlite), with the file kept in IndexedDB
  - Purpose: SQL queries for filter and sort.
  - Pros: SQL; both libraries are MIT licensed (verified).
  - Cons / risk: a new dependency of unknown size (unverified); WebAssembly may be blocked in the MAIN world by the page's CSP (unverified); the table already sorts in memory, so SQL adds little at this scale.
- **D:** Dexie.js over IndexedDB
  - Purpose: an easier IndexedDB API with queries.
  - Pros: Apache-2.0 (verified); a mature API.
  - Cons / risk: a new dependency of unknown size (unverified); the same rewrite and eviction risks as B; little gain over B at this scale.

➡️ **Recommend: A** - the library is small (73 KB per 1,000 songs), the table sorts in memory, and no engine changes
the sync limit. A gives up per-song writes and SQL queries, which the current scale does not need. Revisit B when
a measured size nears half of the limit (a threshold proposed by the assistant, not decided).

---

❓ **Q4** - **Keep filling song details lazily, for the rows and songs the owner sees?**

The table already asks the page's own queue for the titles of untitled rows on the visible page, and Play by
hearts saves the titles it fetches (verified). So each device fills names only for songs it shows or plays. The
vision allows only what YouTube Music provides to the page. Choose whether to keep this lazy fill, to fill all
rated songs in the background, or to carry names in the export file.

- **A:** Keep the lazy fill, for rows on the visible page and songs played (as now)
  - Purpose: names fill on the device where the owner looks.
  - Pros: built; uses only YouTube Music's own queue, as the vision requires; no storage change.
  - Cons / risk: a new device shows song ids until the owner opens the table or plays the song.
- **B:** Fill all rated songs in the background, in small batches
  - Purpose: names on every device without opening the table.
  - Pros: complete names sooner.
  - Cons / risk: many requests to YouTube Music's internal queue for a large library; limits and their effect are unverified; new code to write.
- **C:** Carry names in the export file and import them on a new device
  - Purpose: names move with the backup, with no requests.
  - Pros: no network; the export file already exists.
  - Cons / risk: the owner moves the file by hand each time; this reopens the sync-route decision, which keeps details out of sync, because the export would then hold details; the file grows.

➡️ **Recommend: A** - it is built and matches the vision's rule of using only what YouTube Music provides. It gives
up instant names on a new device. B is the next step if the owner needs full names without opening the table.

### Answer

Owner: Q3=A, Q4=A.

## Decisions

| # | Question | Chosen | Round |
|---|---|---|---|
| D1 | Keep the song details on this device only? | A: keep on this device only. Follow-up: find a way to fill song data on each device (see Q4) | 1 |
| D2 | Keep the browser's sync store for the ratings, and export by hand past its limit? | A: keep the sync store; export by hand past its limit | 2 |
| D3 | Which engine holds the local library? | A: keep one JSON string in localStorage | 3 |
| D4 | How are missing song details filled on a device? | A: keep the lazy fill, for visible rows and songs played | 3 |

## Finish

**Decisions**
- D1: song details stay on this device only. The owner asked for a way to fill them on each device.
- D2: the ratings stay in the browser's sync store; a library past its limit is exported by hand (Q2=A).
- D3: the local library stays one JSON string in localStorage (Q3=A).
- D4: missing song details are filled lazily, for the rows on the visible page and the songs played (Q4=A).

**Plan**
1. No code change follows from these decisions. The current behavior is the decided behavior.
2. Not decided by the owner: a save that fails when localStorage is full. The search found no quota handler in
   the files searched (extension/src/library.ts:78, extension/src/details.ts:52); the callers were not read.
   Record it as a roadmap row before any work.
3. Measure the owner's real library size (the length of the stored library string) before reopening D3.

**Out of scope / open items**
- Names do not sync between devices. A background fill (Q4 option B) and names in the export file (option C)
  were not chosen.
- Unverified: whether localStorage counts characters or bytes; the 5 MiB and 10 MiB conflict; the IndexedDB 60%
  and 80% conflict; the size of the sql.js and wa-sqlite WebAssembly files; the CSP of music.youtube.com.
- The owner's real library size is unknown.

**Risk and undo**
- No code or stored data changes, so nothing needs undoing.
- A failed save may throw an error the owner does not see. Not verified in the user interface.
- This record sits in the folder of a closed work item and is not committed.

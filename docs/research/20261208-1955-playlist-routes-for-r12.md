---
id: 20261208-1955-playlist-routes-for-r12
created: 2026-12-08T19:55:31+07:00
work_item: none
status: current
superseded_by: none
---

# Can a custom playlist of five-heart ratings be sorted by all-time popularity (R12), and by which route?

## Question

How could the userscript let the owner build a custom playlist from their five-heart ratings, and could that playlist be sorted by all-time popularity? The decision that waits on it: whether R12 (worldwide popularity of all time, deferred in `docs/ROADMAP.md`) can be built, and by which route.

Five routes are compared:

- (a) a list kept in the browser and played through YouTube Music's own queue with "Play next";
- (b) saving songs into a YouTube Music playlist on the owner's account;
- (c) a list kept only in the browser and shown inside the page;
- (d) sorting by the play counts the page already shows;
- (e) sorting by an external all-time figure.

This record builds on two records and restates what still holds in them. The terms analysis in `20261208-1804-view-count-local-access.md` is not repeated. The on-page observations in `20261208-1951-view-counts-on-pages.md` are restated below.

## Answer

- **The playlist itself is feasible now, without changing the owner's account.** Routes (a) and (c) keep the list in the browser. The userscript already stores ratings in the browser's localStorage. Route (a) plays the list through the queue with "Play next", the route already exercised in the R22 work.
- **Route (b) is feasible but costly.** It writes to the owner's YouTube account through the Data API. That needs an OAuth client, consent, a broad scope, 50 quota units per write, and a playlist set to manual sort before positions can be set. It is not needed for sorting by popularity.
- **R12 is blocked by the sort key, not by the playlist.** Sorting by all-time popularity needs one figure per song. The only per-song figure seen on the page is "plays" on each row, with no period label, and whether a script may read it automatically is the open terms question in `20261208-1804`. The external route (e) does not have a settled all-time per-song figure either.
- **So R12 can be built only after one of two things is decided:** the owner accepts the open terms question for reading the displayed plays, or accepts an approximate figure from the API per video, which needs a key.

## Findings

| Finding | State | Source |
|---|---|---|
| The userscript stores ratings in the browser's localStorage under one key | verified | `userscript/fivehearts.user.js` (the key `fivehearts.library.v1`) |
| The row action menu on YouTube Music has a "Play next" item, and the R22 work used it | verified in the owner's browser check; not documented | `docs/work/20261208-1543-userscript-queue-playback/report.md` |
| YouTube Music documents a "Play next" item | unverified: no official page found; the support page found covers YouTube on the web, not YouTube Music | Would be settled by a YouTube Music help page that names the item |
| A playlist insert, update or delete costs 50 units, and a list call costs 1 | verified | https://developers.google.com/youtube/v3/determine_quota_cost |
| The daily pool is 10,000 units; `search.list` and `videos.insert` each have a separate 100-per-day bucket | verified in this run; the older record `20261208-1804` left the bucket claim unverified | https://developers.google.com/youtube/v3/determine_quota_cost |
| Writes to playlists need OAuth scopes `youtube`, `youtubepartner` or `youtube.force-ssl` | verified | https://developers.google.com/youtube/v3/docs/playlistItems/insert |
| An API key alone is enough for writes | unverified: the pages list only scopes, and an API key is not a write credential by the pages read | Would be settled by a request on a project the owner controls, with no user data |
| `snippet.position` can be set on an item only when the playlist uses manual sort | verified | https://developers.google.com/youtube/v3/docs/playlistItems/insert |
| A position is zero-based, and a non-manual playlist returns an error | unverified: from a search snippet | Would be settled by the `playlistItems.insert` reference page |
| A YouTube Music playlist is the same object as an API playlist | unverified: a help page says playlists show in the library of both apps (search snippet) | Would be settled by listing the owner's own playlists through the API and comparing them with the app |
| Deleting a playlist cannot be undone | unverified | Would be settled by the `playlists.delete` reference page |
| The API terms treat any browser-based client as an API client, allow access only to develop and operate that client, ban quota circumvention, and let YouTube audit clients | verified in a fetched summary, not verbatim | https://developers.google.com/youtube/terms/api-services-terms-of-service |
| On a song row, the page shows "N plays" as text | verified in `20261208-1951` | page text of a signed-in visit, recorded there |
| The "plays" count on a song row covers a stated period | unverified: no period label on the page | Would be settled by YouTube's help text, or by two readings days apart |
| A script that reads the displayed counts automatically is allowed | unverified: the terms question is open in `20261208-1804` | Would be settled by YouTube's written answer, as that record says |
| A list built from the owner's own ratings, kept in the owner's browser, raises no terms issue | inference: the script reads only the owner's own ratings, but whether it reads page data to build the list is the open point | Would be settled by the same written answer as above |
| No worldwide per-song all-time figure across all versions was found | unverified: limited search (restated from `20261208-1804`) | Would be settled by a wider search of catalogs and their APIs |
| `viewCount` from the API is a current lifetime total per video | verified (restated from `20261208-1804`) | https://developers.google.com/youtube/v3/determine_quota_cost |

## Options compared

| Route | Changes | Needs | Undo | Main risk |
|---|---|---|---|---|
| (a) Browser list through "Play next" | Browser queue only | The page | Clear the queue | The menu is not documented, so a UI change breaks it |
| (b) YouTube playlist via the Data API | The owner's account: a playlist and its items | OAuth client, consent, 50 units per write, manual sort for positions | Remove an item (50 units); delete a playlist (not reversible, unverified) | Quota pool and a broad scope; terms audit |
| (c) Browser-only list shown in the page | Browser storage only | Nothing | Clear storage | None beyond the open point for reading page data |
| (d) Sort by displayed plays | Browser only | The page | Clear the list | Terms question open; period unverified |
| (e) Sort by an external all-time figure | Browser only | A source; an API route needs a key | Clear the list | No settled per-song all-time figure |

## Sources

- https://developers.google.com/youtube/v3/determine_quota_cost
- https://developers.google.com/youtube/v3/docs/playlistItems/insert
- https://developers.google.com/youtube/terms/api-services-terms-of-service (fetched summary, not verbatim)
- https://support.google.com/youtube/answer/7665542 (search snippet only)
- `userscript/fivehearts.user.js`
- `docs/work/20261208-1543-userscript-queue-playback/report.md`
- `docs/research/20261208-1804-view-count-local-access.md` (restated, terms not repeated)
- `docs/research/20261208-1951-view-counts-on-pages.md` (restated)

## Limits of this record

- No account, OAuth client, API key or playlist was created, and no request carried a token or key.
- The terms were read as a summary. The English wording needs checking before anyone relies on it.
- The "Play next" item was seen in a browser check, not in documentation. The UI may change.
- Quota figures change. Re-check the quota page before relying on them.

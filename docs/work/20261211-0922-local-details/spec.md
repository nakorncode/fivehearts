---
id: 20261211-0922-local-details
status: active
created: 2026-12-11T10:40+07:00
kind: feature
---

# Keep song title, artist and album on this device

## Problem

The song table (R43) needs a title, an artist and an album for each song. Only the song id and its hearts
are stored today, so the table would have to fetch every song each time it opens.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The details live under their own browser storage key, outside the library, so sync and export never carry them. | The sync quota is small, and the details would not fit with the ratings. The owner has not answered this choice. | proposed by assistant |
| D2 | The details come from the same queue fetch that Play by hearts uses. Each fetch stores what it returns. The song table fills in the rest when it opens (R43). | Nothing new is fetched for this row. | assistant |
| D3 | A fetch never blanks a stored value: an empty title, artist or album keeps the one already stored. | A short reply must not erase a good name. | assistant |
| D4 | There is no size cap. The browser's local storage holds about 5 MB; an estimate of 1,000 songs at about 150 bytes each is about 150 KB. | Simple, and the estimate is far below the limit. | assistant |
| D5 | Clearing all hearts of a song keeps its details, because they describe the song and not the rating. | The song table can still show the song. | assistant |
| D6 | Broken or wrong-shaped stored details read as empty, with no error shown. | A bad value must not stop the menu. | assistant |

## Acceptance

- [ ] The details are kept under a key that is not the library key, and sync output has no details. Test.
- [ ] Broken storage, a missing storage and wrong shapes read as empty. Test.
- [ ] A merge fills and replaces non-empty fields and keeps stored values where the fetch is empty. Test.
- [ ] Play by hearts stores the details it fetches, and the play itself is unchanged. Test.
- [ ] `check` and the browser test pass.

## Out of scope

- Showing the details (R43); fetching details for songs that are not played or opened.

## Technical shape

A small module holds the details map and its load, save and merge functions, and nothing else. The play
module hands its fetched entries to a callback, and the page passes a callback that merges and saves them.

## Registration points

- none: no README, vision or store text names stored details.

## Risks and unverified facts

- The queue fetch is an undocumented route (see the research record of R40).

## Provenance

- docs/ROADMAP.md, R42 and its note
- docs/work/20261211-1100-browse-and-play/spec.md

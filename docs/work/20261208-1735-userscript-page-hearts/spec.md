---
id: 20261208-1735-userscript-page-hearts
status: done
created: 2026-12-08T17:35:00+07:00
kind: check
---

# Check the hearts on album, artist and home pages

## Problem

R19 showed the hearts on the rows of playlists, the queue and search results, and was tried only there (R19 D8: the album, artist and home pages were not checked). The owner uses those pages too. This item checks them and records what shows. It changes no code.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The check runs on the live music.youtube.com pages: the home page, one album page and one artist page, reached by clicking their links inside the app | The question is about YouTube Music's own pages | assistant |
| D2 | A page shows hearts when it has song rows (`ytmusic-responsive-list-item-renderer` with a watch link) and each has a `.fivehearts-row` control with five buttons. Home cards that are not list rows are not expected to show hearts; the check records them as such | R19 scope: the rows of playlists, the queue and search results. The card layout is not one of them | assistant |
| D3 | No code changes. A page that has song rows but no hearts is set aside as a new row, not fixed here | Keeps the check within its scope | assistant |
| D4 | The script is pasted into the page once, and the other pages are reached inside the app, so the page does not reload. No heart is clicked, so no rating is written and no song starts | The owner's ratings and playback must not change | assistant |

## Acceptance

- [x] Home page: the count of song rows and of rows with hearts is recorded (browser)
- [x] Album page: its song rows have hearts (browser)
- [x] Artist page: its song rows have hearts, or the absence is recorded with the reason (browser)
- [x] No rating was written and no song started (browser: the stored library is unchanged and the player shows no new song)

## Out of scope

- Changing the card layout or adding hearts to cards
- Fixing any page that fails; it is set aside instead

## Risks and unverified facts

- The pasted script is long. A transcription error stops it from running, so no panel appears; the check would then be repeated.
- The album and artist links are picked by pattern, so a page of another shape may not be found.
- The check runs on the owner's signed-in account, without clicking any heart or row.

## Provenance

- docs/work/20261208-1518-userscript-list-hearts (R19 D8)
- docs/ROADMAP.md (R26)

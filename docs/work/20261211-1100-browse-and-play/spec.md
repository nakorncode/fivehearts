---
id: 20261211-1100-browse-and-play
status: active
created: 2026-12-11T11:00+07:00
kind: feature
---

# Browse songs by hearts and play them

## Problem

Hearts cannot yet be used to choose what plays.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Browse is a second page of the menu: category, lowest and highest hearts, sort order, the number of songs and a Fetch and play button. | The owner's description. | docs/ROADMAP.md |
| D2 | Sort orders: song, album and artist name (A to Z, empty last), date loved (newest first, undated last) and shuffle. | The owner's list. | docs/VISION.md |
| D3 | The songs replace the app's queue and no playlist is saved to the account. | Shown to work. | docs/research/20261211-0900-play-rated-list.md |
| D4 | Names and albums come from the entries fetched for the queue, in batches of 100; a failing batch is split so that one gone song does not stop the rest. | Nothing needs to be stored. | assistant |
| D5 | What plays after the list is left to YouTube Music's own Autoplay. | The app's features keep working. | assistant |
| D6 | When the page's internals are missing, a message says so and the queue is left alone. | They are undocumented. | assistant |

Withdrawn: creating a playlist in the account; the player's loadPlaylist.

## Acceptance

- [ ] The selection holds exactly the songs of the category within the hearts range. Test.
- [ ] Each sort order is applied. Test.
- [ ] A bad id is skipped and reported; a total failure changes nothing. Test.
- [ ] In Chromium on a local page, Fetch and play leaves the chosen songs as the queue in order. e2e.
- [ ] `check` passes.

## Out of scope

- Saving a playlist; turning Autoplay off.

## Technical shape

A module that talks to the app's queue behind a small interface, so tests can stand in for the page.

## Registration points

- Extension README layout: task 01.

## Risks and unverified facts

- Undocumented internals that may change.
- More than 200 songs was not tried on the live site.

## Provenance

- docs/research/20261211-0900-play-rated-list.md

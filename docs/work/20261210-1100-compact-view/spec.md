---
id: 20261210-1100-compact-view
status: active
created: 2026-12-10T11:00+07:00
kind: feature
---

# Switch between the classic view and a compact song table

## Problem

The player shows little about each song, and lists cannot be sorted or filtered in one dense view.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | A fixed Classic and Compact switch at the top; compact is a panel between the top bar and the player bar. The choice is remembered. | Classic stays untouched underneath. | assistant |
| D2 | Two sources: the queue and the current page, chosen by the user. | The roadmap row names queue or playlist. | assistant |
| D3 | Columns: title, artist, album, time, hearts. A header sorts, a text box and a heart select filter. | Roadmap row and vision. | docs/VISION.md |
| D4 | Rows come from the page elements' own data; no request is made. | docs/research/20261210-1050-column-sources.md | docs/research/20261210-1050-column-sources.md |
| D5 | Play clicks the element's own play button; an album link navigates inside the app. | Checked on the live site on 2026-12-10; playback is not interrupted. | assistant |
| D6 | Native elements with minimal style. | The owner asked for function first. | the user's words, 2026-12-10 |

Withdrawn: replacing YouTube Music's own elements.

## Acceptance

- [ ] Parsers turn queue and list element data into title, artist, album and time, with tests.
- [ ] Sorting and filtering are tested pure functions.
- [ ] On a simulated page the compact tab shows one row per queue song, rating in the table stores hearts, and classic hides the table.
- [ ] `npm --prefix extension run check` passes.

## Out of scope

- Year and plays columns (R30, R12) and the table of rated songs (R31).

## Technical shape

One pure module reads songs from element data, one sorts and filters, one draws the view.

## Registration points

- Extension README layout list: task 01.

## Risks and unverified facts

- Element data and the navigation event are not public interfaces.
- The table lists only the rows the page has drawn; long playlists load more on scrolling.

## Provenance

- docs/research/20261210-1050-column-sources.md

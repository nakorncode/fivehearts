---
id: 20261211-1030-loved-date
status: active
created: 2026-12-11T10:30+07:00
kind: feature
---

# Remember when a song was loved

## Problem

Browsing should sort by the date a song was loved, and no date is stored.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The date is when the song first got hearts in that category. Changing the number keeps it; clearing removes it. | "Loved date" is when it was first loved. | assistant |
| D2 | Dates are kept beside the ratings, in an optional `loved` part, as seconds since 1970. The ratings keep their shape. | Old data stays valid without a migration. | assistant |
| D3 | Export, import and sync carry the dates. Sync then holds roughly half as many songs, still over a thousand. | A date lost on another device would break the sort there. | proposed by assistant |
| D4 | Ratings given earlier have no date. | None can be known. | docs/ROADMAP.md |
| D5 | When two copies disagree on a date, a side that changed the rating wins; otherwise the synced one. | Both devices end with one date. | assistant |

Withdrawn: storing the date inside the rating value.

## Acceptance

- [ ] First hearts set a date, a change keeps it, clearing removes it. Test.
- [ ] Rename, delete, export, import and sync keep or drop dates with their hearts. Test.
- [ ] A library without dates loads and syncs as before. Test.

## Out of scope

- Showing the date; sorting by it (R40).

## Technical shape

The library module owns the dates; sync merges them with the ratings.

## Registration points

- none

## Risks and unverified facts

- none

## Provenance

- docs/ROADMAP.md

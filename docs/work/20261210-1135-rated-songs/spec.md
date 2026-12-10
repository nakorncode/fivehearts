---
id: 20261210-1135-rated-songs
status: active
created: 2026-12-10T11:35+07:00
kind: feature
---

# The compact table lists every rated song

## Problem

Rated songs can only be seen where the page happens to list them.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | A third table source, Rated, lists every song with a rating in any category. | The vision asks for all rated songs. | docs/VISION.md |
| D2 | Title, artist, album, time, year and plays of rated songs are kept on the device under their own key. The ratings keep their shape. | Only a song id was stored, and old ratings must not be touched. | assistant |
| D3 | A song rated earlier fills in when it is next seen; until then it shows its id. | No requests are made. | docs/ROADMAP.md |
| D4 | Details of a song with no rating left are not stored. | Keeps storage small. | assistant |
| D5 | Play opens the song by its id inside the app. | Checked on the live site on 2026-12-10. | assistant |
| D6 | Unreadable stored details are left as they are and not overwritten. | Same rule as for ratings. | assistant |

Withdrawn: adding details into the ratings object.

## Acceptance

- [ ] Rating a listed song stores its details; removing its last rating drops them. Test.
- [ ] A later sighting without a value does not erase a known value. Test.
- [ ] The Rated source lists rated songs, known or not, and can be sorted and filtered. Test.
- [ ] Corrupt stored details are not overwritten, and ratings still work. Test.

## Out of scope

- Putting song details into the export file (decided with sync, R17).

## Technical shape

A pure module loads, merges and saves the details; the view feeds it what it sees.

## Registration points

- Extension README layout list: task 01.

## Risks and unverified facts

- none

## Provenance

- docs/research/20261210-1050-column-sources.md

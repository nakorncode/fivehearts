---
id: 20261210-1245-similar-links
status: active
created: 2026-12-10T12:45+07:00
kind: feature
---

# Links to outside sites for similar songs

## Problem

YouTube Music's own suggestions miss songs, such as anime songs split across singer units.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Each row links to Music-Map (artist), Last.fm (track) and a web search for similar songs. | Music-Map was seen working; the search always answers. | docs/research/20261210-1245-similar-song-sites.md |
| D2 | The Last.fm link ships although its pattern was not verified. | It is the only one of the three that lists similar songs. | proposed by assistant |
| D3 | The artist is the first one named. | Sites do not know joined names. | assistant |
| D4 | Links open in a new tab without a referrer, and nothing is requested until clicked. | The vision asks for links only. | docs/VISION.md |

Withdrawn: reading similar songs from any service.

## Acceptance

- [ ] The three addresses encode names safely, including Japanese and `&`. Test.
- [ ] A row without a title or artist has no links. Test.

## Out of scope

- Choosing which sites show.

## Technical shape

A pure module builds the links; the table adds one column.

## Registration points

- Extension README layout list: task 01.

## Risks and unverified facts

- The Last.fm pattern.

## Provenance

- docs/research/20261210-1245-similar-song-sites.md

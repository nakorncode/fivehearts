---
id: 20261210-1050-column-sources
status: active
created: 2026-12-10T10:50+07:00
kind: chore
---

# Know where each table column comes from

## Problem

The compact table needs album, year, plays and a release date, and it was unknown which pages hold them.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The table reads the data of the page's own elements and makes no request of its own. | The first version uses only what the page shows. | docs/VISION.md |
| D2 | The release column shows the year only. | No outside source was confirmed to give a full date without caveats, and showing outside data would change the vision. The owner asked for the study, so this may be reopened. | proposed by assistant |
| D3 | Facts seen about a song on one page are kept on the device and fill the table elsewhere. | Plays appear on search and album pages but not in the queue. | assistant |

Withdrawn: an API key shipped inside the extension.

## Acceptance

- [ ] A research record names the source of each column per page, with what is verified.

## Out of scope

- Any code, and links to similar-song sites (R34).

## Technical shape

One research record.

## Registration points

none

## Risks and unverified facts

- Element data is not a public interface and can change at any time.

## Provenance

- docs/research/20261210-1050-column-sources.md

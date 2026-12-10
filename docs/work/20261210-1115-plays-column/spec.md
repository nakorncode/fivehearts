---
id: 20261210-1115-plays-column
status: active
created: 2026-12-10T11:15+07:00
kind: feature
---

# The compact table shows plays and sorts by them

## Problem

Popularity cannot be compared in the table.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Plays are the number of a row's own "N plays" text. "views" is a different count and is not used. | An earlier check found the two differ. | docs/work/20261208-2031-userscript-show-plays/spec.md |
| D2 | A figure seen on any list is remembered while the page stays open and fills the queue. | The queue has no plays. | docs/research/20261210-1050-column-sources.md |
| D3 | The column writes the figure as the page rounds it, such as 557M. | Compact, and no false precision. | assistant |
| D4 | English page text only. | Other wording was not checked. | assistant |

Withdrawn: outside play counts.

## Acceptance

- [ ] "3.7B plays", "988M plays", "1.2K plays" and "1,234 plays" parse to whole numbers; "9.8M views" and empty text give none. Tests.
- [ ] The column sorts, most first on the first click, with songs without a figure last. Tests.
- [ ] A queue song shows the figure seen on a list row of the same song. Test on a simulated page.

## Out of scope

- Keeping the figures after the page is closed (R31).

## Technical shape

The song reader gains a plays figure; the view keeps a map by video id.

## Registration points

none

## Risks and unverified facts

- Songs never seen on a list with plays show an empty cell.
- YouTube's Terms may restrict automated reading of pages; the owner accepted this on 2026-12-08.

## Provenance

- docs/research/20261210-1050-column-sources.md

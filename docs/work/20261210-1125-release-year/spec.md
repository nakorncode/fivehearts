---
id: 20261210-1125-release-year
status: active
created: 2026-12-10T11:25+07:00
kind: feature
---

# The compact table shows the release year

## Problem

The table does not say when a song came out.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The year only, taken from the queue's byline. | The page holds no full date. | docs/research/20261210-1050-column-sources.md |
| D2 | A year seen in the queue is remembered while the page is open and fills other rows. | Lists have no year. | assistant |

Withdrawn: outside sources for full dates.

## Acceptance

- [ ] A queue byline ending in a year gives that year; one ending in views or likes gives none. Test.
- [ ] The Year column sorts, songs without a year last.

## Out of scope

- Full dates, and the year printed in an album page header.

## Technical shape

The song reader gains a year.

## Registration points

none

## Risks and unverified facts

- Video songs have no year.

## Provenance

- docs/research/20261210-1050-column-sources.md

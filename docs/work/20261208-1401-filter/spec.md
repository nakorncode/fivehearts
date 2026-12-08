---
id: 20261208-1401-filter
status: active
created: 2026-12-08T14:01:00+07:00
kind: feature
---

# Filter the library by hearts and play the result

## Problem

The owner wants to hear only the songs liked this much, in this category.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The library can show all songs, those with at least 1 to 5 hearts in the chosen category, or those not rated in it | "At least" suits listening; "not rated" finds what still needs hearts | assistant |
| D2 | The filter applies to the library, not to search results | Search results are for finding songs | assistant |
| D3 | A song whose hearts change stays on screen until the list is shown again | Rows must not vanish under the pointer | assistant |
| D4 | Double click plays the shown list from that song, and Play all starts it from the top, or at a random song when shuffle is on | The shown list behaves as a playlist | assistant |

Withdrawn: a text filter, not asked for in this item.

## Acceptance

- [ ] `cargo test`, clippy and format checks pass, with tests for each kind of filter
- [ ] The window filters by category and level and Play all plays the shown songs

## Out of scope

- Sorting; text search inside the library

## Technical shape

A table module that turns the library, a category and a level into the shown list.

## Risks and unverified facts

- None.

## Provenance

- docs/ROADMAP.md

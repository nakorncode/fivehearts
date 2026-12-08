---
id: 20261208-1353-categories
status: active
created: 2026-12-08T13:53:00+07:00
kind: feature
---

# Heart categories

## Problem

One liking does not say why a song is liked: calm, upbeat, good for an activity.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | `overall` is built in and is the category shown at start | The owner's default | docs/ROADMAP.md |
| D2 | A chooser picks the category that all hearts on screen show and change | One hearts column stays readable with any number of categories | assistant |
| D3 | A name is trimmed, at most 30 characters and unique without regard to case | Two near-equal names would split ratings by mistake | assistant |
| D4 | Only a category that holds no rating can be removed | A typo can be undone and no rating is ever lost | assistant |

Withdrawn: renaming for now.

## Acceptance

- [x] `cargo test`, clippy and format checks pass, with tests for adding, refusing and removing categories and for one song rated in two
- [x] The window creates a category, switches to it and rates a song there without changing `overall`

## Out of scope

- Renaming; showing several categories side by side

## Technical shape

The library already stores a category list; add its rules and a chooser.

## Risks and unverified facts

- None.

## Provenance

- docs/ROADMAP.md

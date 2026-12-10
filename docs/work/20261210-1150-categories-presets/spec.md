---
id: 20261210-1150-categories-presets
status: active
created: 2026-12-10T11:50+07:00
kind: feature
---

# Remove heart categories, and get suggestions at first start

## Problem

A category can be added but never removed, and a new user starts with only `overall`.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Removing a category also removes its ratings, after a question that says how many. `overall` cannot be removed. | Hidden ratings would come back unexpectedly under the same name. | proposed by assistant |
| D2 | The suggestions are fun, slow, deep meaning and focus. | The owner's examples. | docs/VISION.md |
| D3 | They appear once, in a small box with checkboxes, while no category exists. Nothing is added without a click. | The user chooses. | assistant |

Withdrawn: adding presets without asking.

## Acceptance

- [ ] Removing a category drops its ratings and keeps the others. Test.
- [ ] The Remove button asks first, and refusing changes nothing. Test.
- [ ] The box adds the ticked suggestions and does not appear again. Test.

## Out of scope

- Renaming or ordering categories.

## Technical shape

A pure remove function; a small module draws the suggestion box.

## Registration points

- Extension README layout list: task 01.

## Risks and unverified facts

- none

## Provenance

- docs/VISION.md

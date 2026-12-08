---
id: 20261208-1342-hearts
status: active
created: 2026-12-08T13:42:00+07:00
kind: feature
---

# Give songs one to five hearts

## Problem

The owner wants to say how much they like a song, and change it as the feeling changes.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Every table row and the player bar show five clickable hearts | Rating is the main action, including while listening | assistant |
| D2 | Clicking a heart sets that level; clicking the current level clears it | One control to raise, lower and clear | assistant |
| D3 | Rating a song that is not saved also saves it to the library | A rated song should not be lost from sight | assistant |
| D4 | No hearts means not rated, never disliked; one heart is a small liking | The owner's meaning | docs/ROADMAP.md |
| D5 | Hearts are drawn as shapes, not as text characters | They look the same with any font | assistant |

Withdrawn: a dislike button.

## Acceptance

- [x] `cargo test`, clippy and format checks pass, with tests for setting, changing, clearing and keeping hearts after a restart
- [x] The table and the player bar show hearts
- [ ] A person clicks hearts and sees them change and stay after a restart (posted clicks changed the saved file; a person has not tried)

## Out of scope

- Other categories, filtering and sorting

## Technical shape

The library already holds ratings; add read and write calls and a hearts control.

## Risks and unverified facts

- Clicking has not been tried by a person.

## Provenance

- docs/ROADMAP.md

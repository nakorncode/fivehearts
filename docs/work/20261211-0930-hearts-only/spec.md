---
id: 20261211-0930-hearts-only
status: active
created: 2026-12-11T09:30+07:00
kind: refactor
---

# Keep only hearts, categories, backup and sync

## Problem

The vision was narrowed; most features and all of the earlier native player no longer belong.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Remove the compact view, song columns, similar links, keep playing, list sort and filter, Queue shown and the preset box, with their code and tests. | Out of scope now. | docs/VISION.md |
| D2 | Remove the Rust sources, the interface file, `scripts/` and `spikes/`. | All served the native player; git keeps them. | assistant |
| D3 | Stored values of removed features are left in the browser untouched; ratings keep their shape. | No migration is needed and nothing is lost. | assistant |
| D4 | The ignore rules for `.tools/` and `target/` stay. | Those untracked folders may still be on the owner's disk. | assistant |

Withdrawn: keeping `spikes/` as a record.

## Acceptance

- [ ] No Rust file or removed feature remains in the tracked sources.
- [ ] Hearts on the player bar and lists, categories, export, import and sync still work. `check` and `e2e` pass.
- [ ] README and AGENTS.md describe only what remains.

## Out of scope

- The floating menu (R38).

## Technical shape

Deletions, and a smaller page script and library.

## Registration points

- README, extension README, AGENTS.md checks: task 01.

## Risks and unverified facts

- none

## Provenance

- docs/VISION.md

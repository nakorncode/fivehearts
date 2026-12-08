---
id: 20261208-1325-shuffle-repeat
status: active
created: 2026-12-08T13:25:00+07:00
kind: feature
---

# Shuffle and repeat

## Problem

The queue only plays in order and stops at its end.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Shuffle puts the current song first and the rest of the queue in random order; turning it off continues in list order from the current song | What music players do, and no song repeats before all have played | assistant |
| D2 | Repeat has three settings: off, all and one | Same as YouTube Music | assistant |
| D3 | Repeat one uses the player's own file loop, and Next still moves on | No second request for the same song | assistant |
| D4 | A change of shuffle or repeat replaces the song fetched ahead | The old one would play out of turn | assistant |
| D5 | Shuffle and repeat are not remembered after a restart | Settings storage does not exist yet | assistant |
| D6 | The layout warning of the track table is fixed here | Slint says it may crash the app | assistant |

Withdrawn: none.

## Acceptance

- [ ] `cargo test`, clippy and format checks pass, with queue tests for shuffle, repeat all, repeat one and a change while a song is fetched ahead
- [ ] The window has a shuffle button and a repeat button that show their setting
- [ ] The smoke run still passes
- [ ] The build prints no layout warning

## Out of scope

- Remembering the settings; radio

## Technical shape

The queue state machine keeps a play order over the queue.

## Risks and unverified facts

- After a stream address expires under repeat one, the loop may restart where the song was resumed.

## Provenance

- docs/decisions/20261208-1226-playback-engine.md

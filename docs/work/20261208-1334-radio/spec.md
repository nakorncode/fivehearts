---
id: 20261208-1334-radio
status: active
created: 2026-12-08T13:34:00+07:00
kind: feature
---

# Keep playing with radio when the list ends

## Problem

Playback stops after the last song. YouTube Music goes on by itself.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | When the queue reaches its last song, songs from the YouTube Music radio of that song are added to the queue | Matches autoplay, and they are fetched ahead so there is no pause | assistant |
| D2 | Songs already in the queue are not added again | No immediate repeats | assistant |
| D3 | Repeat all keeps to the queue; there is no separate autoplay switch yet | Repeat all already says "stay in my list" | assistant |
| D4 | Radio songs are not added to the library | The library holds what the owner chose | assistant |
| D5 | After a failed radio request, pressing Next tries again | A network fault should not end autoplay for good | assistant |

Withdrawn: none.

## Acceptance

- [x] `cargo test`, clippy and format checks pass, with queue tests for asking, extending, duplicates, a late answer and a failure
- [x] The smoke run plays past the end of a one-song queue

## Out of scope

- An autoplay switch; showing the queue

## Technical shape

The queue state machine asks for radio as an action; the driver answers it through the catalog.

## Risks and unverified facts

- The radio comes from an unofficial interface and may change.

## Provenance

- docs/decisions/20261208-1251-resolver-split.md

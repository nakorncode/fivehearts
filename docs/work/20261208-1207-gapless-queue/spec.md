---
id: 20261208-1207-gapless-queue
status: active
created: 2026-12-08T12:07:00+07:00
kind: chore
---

# Songs follow each other without a wait

## Problem

Finding the stream of a track takes about 4 seconds. If the player does that when a song ends, the listener waits in silence.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The player runs mpv as a separate process and drives it over its JSON IPC pipe | No native library to link or ship beside the program, and a crash in playback leaves the app running | assistant |
| D2 | The app finds the next stream while the current track plays and appends the direct address to the mpv queue | mpv can then open the next stream ahead | assistant |
| D3 | The spike compares this with leaving mpv to find each stream when it reaches the track | Shows what prefetch buys | assistant |

Withdrawn: linking libmpv into the app.

## Acceptance

- [ ] A script plays at least 5 track changes with prefetch, each followed by advancing playback
- [ ] The median wait at a track change with prefetch is under 500 ms
- [ ] The same figure without prefetch is reported
- [ ] A research record and a decision record hold the result

## Out of scope

- Shuffle, repeat, error recovery and the real app

## Technical shape

One throwaway script that talks to mpv over its pipe.

## Risks and unverified facts

- Muted playback with seeks near the end stands in for listening to whole songs.

## Provenance

- docs/research/20261208-1131-signed-out-playback.md

---
id: 20261208-1239-search-and-play
status: active
created: 2026-12-08T12:39:00+07:00
kind: feature
---

# Search for songs and play them

## Problem

There is no app yet. The owner wants a light desktop player in place of the YouTube Music PWA.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | One Rust package with a library for the logic and a small program for the window | Logic can be tested and exercised without a window | assistant |
| D2 | Interface, playback engine and resolvers follow the recorded decisions | Settled by the spikes | docs/decisions/ |
| D3 | The playback engine is a pure state machine that receives events and returns actions, run by a thin async driver | Queue behaviour, and later shuffle, repeat and radio, can be tested without mpv or the network | assistant |
| D4 | mpv holds only the current and the next track | The app owns the order | docs/decisions/20261208-1226-playback-engine.md |
| D5 | Playing a search result queues the results from that row on | What a music player usually does | assistant |
| D6 | The helper programs are looked up in a folder named by `FIVEHEARTS_TOOLS`, in `tools` beside the program, or in `.tools` next to the `target` folder of a development build | Installation is a later roadmap item | assistant |
| D7 | The package declares no licence yet | The owner has not answered whether a GPL app is acceptable | assistant |

Withdrawn: linking libmpv.

## Acceptance

- [ ] `cargo test` and `cargo clippy --all-targets -- -D warnings` pass
- [ ] `cargo run --release --example smoke` searches, plays a track, moves to the next one and exits 0
- [ ] The window has a search box, a result list and play or pause, previous, next, seek and volume controls
- [ ] A person plays a song from the window and hears it

## Out of scope

- Library, ratings, shuffle, repeat, radio, media keys and installation

## Technical shape

Track model, tool lookup, stream resolver, catalog search, a playback module (queue state machine, mpv connection, driver) and the window.

## Risks and unverified facts

- A person has not heard a track change without mute.

## Provenance

- docs/decisions/, docs/research/

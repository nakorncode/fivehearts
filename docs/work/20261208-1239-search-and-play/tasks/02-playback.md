---
id: 02
status: done
blocked_by: [01]
owns: [src/lib.rs, src/playback, examples]
---

# Playback engine

## Goal

A queue plays through mpv with the next track prefetched, driven by commands and reporting its state.

## Acceptance

- [x] Unit tests cover prefetch, advance, next, previous, end of list, resolve failure and stale results
- [x] `cargo run --release --example smoke` exits 0

## Notes

Written by the lead: the Windows pipe needs overlapped input and output, and shuffle, repeat and radio build on this state machine.

Ran `cargo test` (23 passed), clippy clean, and the smoke example: search 20 tracks, played, skipped to the prefetched track, exit 0.

---
id: 20261208-1235-stream-resolver
status: active
created: 2026-12-08T12:35:00+07:00
kind: chore
---

# Choose how the app finds songs and streams

## Problem

The app needs search, radio and stream addresses without an account. yt-dlp works but starts a heavy process with a JavaScript runtime for each track. A Rust library might do the same inside the app.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Compare yt-dlp with the rustypipe library, signed out, on the same 20 radio tracks | rustypipe is the Rust client found by the research | docs/research/20261208-1137-playback-approaches.md |
| D2 | A stream counts as working only when an HTTP request for its first bytes succeeds | An address that is returned but refused is useless | assistant |
| D3 | Streams move to rustypipe only if at least 19 of 20 work without an extra helper program; search and radio may move on their own | Playing music matters more than memory | assistant |
| D4 | Search and radio use rustypipe, streams use yt-dlp | Light and fast for search; unsure because rustypipe has had no release since April 2025 and is GPL-3.0. If wrong, search moves back to yt-dlp and is slower | proposed by assistant |

Withdrawn: writing our own client.

## Acceptance

- [ ] A program reports whether rustypipe search and radio work signed out
- [ ] It reports for 20 tracks how many streams work, the time for each, and its peak memory
- [ ] A research record compares this with yt-dlp, and a decision record names the choice

## Out of scope

- Signing in, downloading whole files and the real app

## Technical shape

One throwaway Rust program.

## Risks and unverified facts

- One run on one home connection does not show how often either breaks.

## Provenance

- docs/research/20261208-1131-signed-out-playback.md
- docs/research/20261208-1225-gapless-queue.md

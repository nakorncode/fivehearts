---
id: 20261208-1226-playback-engine
status: in-force
superseded_by: none
created: 2026-12-08T12:26:00+07:00
work_item: 20261208-1207-gapless-queue
---

# mpv runs as a separate process and the app prefetches the next stream

## Decision

The app drives mpv over its JSON IPC pipe. While a track plays, the app resolves the next one, waits until its `available_at` time, and appends the direct address to the mpv queue with gapless audio and playlist prefetch on.

## Why

Track changes took about 1 ms this way against about 9 s when mpv resolved each track itself. Linking libmpv was rejected: it needs a native library at build time and a playback crash would take the app down.

## Consequences

- The app owns the queue order, so shuffle and repeat change what is prefetched.
- Jumping to a track that was not prefetched shows a loading state for several seconds.
- The app ships or fetches `mpv.exe`.

See the [research record](../research/20261208-1225-gapless-queue.md).

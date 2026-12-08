---
id: 20261208-1251-resolver-split
status: in-force
superseded_by: none
created: 2026-12-08T12:51:00+07:00
work_item: 20261208-1235-stream-resolver
---

# yt-dlp finds streams; rustypipe handles search and radio

## Decision

Stream addresses come from yt-dlp. Search, radio and track metadata come from rustypipe, behind one interface of the app so that yt-dlp can take over if rustypipe breaks.

## Why

In the probe, rustypipe's default client gave addresses that did not allow a full download; its TV client failed to read the signature code and returned no address. For search and radio it runs inside the app, while yt-dlp starts a separate process for each call, which peaked at about 343 MB when resolving a stream; its memory for search and radio was not measured. Using yt-dlp for everything was the simpler option and remains the fallback.

## Consequences

- The app ships or fetches `yt-dlp.exe` and a JavaScript runtime, and must be able to update them.
- rustypipe is GPL-3.0, so a published app is GPL-3.0. This agrees with the GPL option of Slint.
- rustypipe has had no release since April 2025.

See the [research record](../research/20261208-1250-stream-resolver.md).

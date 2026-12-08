---
id: 20261208-1250-stream-resolver
created: 2026-12-08T12:50:00+07:00
work_item: 20261208-1235-stream-resolver
status: current
superseded_by: none
---

# Can rustypipe replace yt-dlp for search, radio and streams?

## Question

Compare the two signed out. The choice of resolver waits on this.

## Answer

For search and radio, rustypipe works and is light. For streams it did not: without a helper program, none of the 20 addresses from its default client choice allowed a full download, and the one probed by range served only the first mebibyte. Its TV client, tried on its own, returned no address for any of the 20 tracks. The one yt-dlp address probed served the whole file, so streams stay with yt-dlp.

## Findings

| Finding | State | Source |
|---|---|---|
| rustypipe search returns 20 results and radio 50 tracks, signed out | verified | `cargo run --release` in `spikes/resolver` |
| rustypipe returns a stream address in about 0.1 to 0.2 s, and the whole probe peaked at about 21 to 22 MB | verified | `spikes/resolver/result.txt` |
| All 20 rustypipe addresses answered a request for the first 1 KB, and none allowed a full download (403) | verified | two runs: first bytes only, then the full download in `result.txt` |
| A rustypipe address (iOS client) serves bytes 0 to 1,048,575 and refuses later ranges | verified | `spikes/resolver/ranges.mjs`, one track; output not saved |
| A yt-dlp address (TV client) serves every range and the whole file | verified | `spikes/resolver/ranges.mjs`, one track, output not saved; mpv playback in `spikes/gapless/` |
| The rustypipe TV client returns no address for any of the 20 tracks: `could not extract sig fn name`, then `could not get deobf data` | verified | `resolver-probe.exe tv`, `spikes/resolver/result-tv.txt` |
| rustypipe with the `rustypipe-botguard` helper can serve whole streams | unverified | install the helper and rerun the probe |
| yt-dlp resolved 20 of 20 radio tracks, median 4.2 s, and peaked at about 343 MB while resolving one track; it requested no stream bytes in the 20-track run | verified | [earlier record](20261208-1131-signed-out-playback.md) |
| yt-dlp streams work for the same 20 tracks as the rustypipe run | unverified | resolve those ids with yt-dlp and download each |
| The last rustypipe release is 0.11.4, updated 2025-04-23 | verified | crates.io API |
| rustypipe is licensed GPL-3.0 | verified | its `Cargo.toml` |

## Sources

- `spikes/resolver/`
- https://crates.io/crates/rustypipe

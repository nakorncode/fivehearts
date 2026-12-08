---
id: 20261208-1131-signed-out-playback
created: 2026-12-08T11:31:00+07:00
work_item: none
status: current
superseded_by: none
---

# Can a signed-out native player replace the YouTube Music PWA?

## Question

Do search, radio and playback work without an account through yt-dlp and mpv, and how much memory do they use compared with the web page? The architecture decision waits on this.

## Answer

Yes for search, radio and playback in a short run on one home connection. While playing, mpv used about 40 to 70 MB against about 394 MB for a clean Edge app window. Resolving a stream briefly needs a few hundred MB more and takes about 4 seconds, so the app must resolve the next track ahead of time. Memory of a native UI is not included.

## Findings

| Finding | State | Source |
|---|---|---|
| Search returns video ids signed out | verified | `yt-dlp --flat-playlist "https://music.youtube.com/search?q=yoasobi+idol#songs"`; one result had an empty title |
| Radio (`RDAMVM<id>`) returns at least 60 tracks signed out | verified | `yt-dlp --flat-playlist -I 1:60` on the watch URL |
| 20 of 20 radio tracks resolve to Opus (format 251, 125 to 148 kbps), median 4.2 s | verified | `spikes/playback/resolve.ps1` |
| Stream metadata includes artist, album, duration and view count, with no API key | verified | `yt-dlp --print` on one track; view count on all 20 |
| mpv private memory is 41 to 70 MB, one process | verified | `spikes/playback/measure.ps1 -Target mpv`, muted: 41.2 MB at position 82 s, 70.2 MB at 23 s (shorter warmup) |
| A clean Edge app window is 393.9 MB steady, 592 MB highest sample (at least 2 s apart), 11 processes | verified | `spikes/playback/measure.ps1 -Target edge`, muted, signed out, no user-installed extensions, position 98 s |
| yt-dlp with deno peaks at about 343 MB working set while resolving one track | verified | one ad-hoc run with no committed script, sampled every 50 ms; working set includes shared pages, so it is not directly comparable with the private figures |
| The signed-in PWA in daily use needs more than the clean window | unverified | measure the real PWA process tree |
| No ads in mpv playback | unverified | listen through many tracks; none was seen in this run |
| Resolution keeps working over long sessions without bot checks | unverified | run for several days and many tracks |
| mpv plays a whole queue with prefetch and no gap | unverified | feed tracks over the IPC pipe or libmpv; this run loaded one track |
| A Rust InnerTube client can replace yt-dlp and lower the resolve peak | unverified | try rustypipe |

## Sources

- Tools from their official GitHub releases: yt-dlp 2026.12.06, mpv 0.42.0, deno 2.9.8.
- `spikes/playback/`

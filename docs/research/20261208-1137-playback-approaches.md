---
id: 20261208-1137-playback-approaches
created: 2026-12-08T11:37:00+07:00
work_item: none
status: current
superseded_by: none
---

# Which approach can play YouTube Music in a custom, ad-free player?

## Question

Choose between the official embedded player, a wrapper around music.youtube.com, a browser extension and native stream playback. The architecture waits on this.

## Answer

Native stream playback is the only candidate that meets the low-memory goal. The official embedded player cannot be ad-free or audio-only under its policies. A WebView2 wrapper and an extension both keep the web page loaded. Measured results for the native route are in [20261208-1131-signed-out-playback](20261208-1131-signed-out-playback.md).

## Findings

| Finding | State | Source |
|---|---|---|
| The YouTube Developer Policies forbid blocking ads, changing the standard player and separating audio from video through the API | verified | https://developers.google.com/youtube/terms/developer-policies-guide |
| yt-dlp needs PO tokens for several clients, and the `web` client offers only SABR formats | verified | https://github.com/yt-dlp/yt-dlp/wiki/PO-Token-Guide |
| Google blocks OAuth authorization in embedded webviews | verified | https://developers.googleblog.com/2021/06/upcoming-security-changes-to-googles-oauth-2.0-authorization-endpoint.html |
| The normal web sign-in is also blocked inside WebView2 | unverified | sign in to music.youtube.com in a Tauri window |
| WebView2 plays YouTube Music and can load uBlock Origin Lite | unverified | build a Tauri window and test both |
| A WebView2 wrapper uses about as much memory as the browser page | unverified | measure a Tauri window; it is expected because the engine and page are the same |
| Brave's adblock-rust supports network rules and uBO scriptlets | verified | https://github.com/brave/adblock-rust |
| YouTube inserts some ads into the stream on the server, which blockers cannot remove reliably | unverified | https://adguard.com/en/blog/youtube-server-side-ad-insertion.html (undated report); long listening runs |
| Playing extracted streams breaks the YouTube Terms of Service | unverified | read the current Terms of Service |
| rustypipe is a maintained Rust client for search, radio and playback data | unverified | check releases at https://codeberg.org/Leoccker/rustypipe and run it |

## Sources

- The links above, read or found by research sub-agents on 2026-12-08.

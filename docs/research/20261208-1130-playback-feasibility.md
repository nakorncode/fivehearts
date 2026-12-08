# Feasibility research (2026-12-08)

A first pass, mostly from search results with a few pages read. "Checked" means the claim was read on a primary page. "Unconfirmed" means it needs a test or a better source.

## Playback outside the web page

- Checked: yt-dlp needs PO tokens for most clients, and the `web` client offers only SABR formats. [PO Token Guide](https://github.com/yt-dlp/yt-dlp/wiki/PO-Token-Guide)
- Checked: the YouTube Developer Policies forbid blocking ads or changing the standard player through the API, and separating audio from video. This rules out an ad-free or audio-only player on the IFrame API. [Policy guide](https://developers.google.com/youtube/terms/developer-policies-guide)
- Unconfirmed: maintenance status of [rustypipe](https://codeberg.org/Leoccker/rustypipe), a Rust InnerTube client.

## Wrapping the web page in WebView2

- Checked: Google blocks OAuth authorization in embedded webviews. [Announcement](https://developers.googleblog.com/2021/06/upcoming-security-changes-to-googles-oauth-2.0-authorization-endpoint.html)
- Unconfirmed: whether the normal web sign-in on music.youtube.com is also blocked in WebView2. Test this first.
- Unconfirmed: playback, media keys and uBlock Origin Lite inside a wry window.
- Checked: [adblock-rust](https://github.com/brave/adblock-rust) supports network rules and uBO scriptlets.

## Ads

- Unconfirmed: reports of server-side ad insertion that blockers cannot remove reliably. [AdGuard](https://adguard.com/en/blog/youtube-server-side-ad-insertion.html)
- Unconfirmed: blocking ads on the web page is expected to break YouTube's Terms of Service. Read the current terms before relying on it or distributing the app.

## Queue and radio

- Checked: ytmusicapi returns a radio queue through `get_watch_playlist(radio=True)`. [Docs](https://ytmusicapi.readthedocs.io/en/1.11.0/reference/watch.html)
- Unconfirmed: calling the same InnerTube endpoints from the signed-in page.

## Popularity sorting

- All time: YouTube Data API `statistics.viewCount`. It counts video views, not YouTube Music plays. `videos.list` costs 1 unit of a 10,000 unit daily quota. [Quota](https://developers.google.com/youtube/v3/determine_quota_cost)
- This month, worldwide: no source found. A workaround is to store view count snapshots and compare them over 30 days. This only works from the day collection starts.
- Alternative: [ListenBrainz popularity](https://listenbrainz.readthedocs.io/en/latest/users/api/popularity.html), which covers its own users only.

## Prior art

- [Pear Desktop](https://github.com/pear-devs/pear-desktop) (formerly th-ch/youtube-music): MIT, Electron, plugin hooks. A plugin there is the fallback if the WebView2 spike fails.
- Rust clients exist (ytm-rs, Limusic, Auricle, youtui). Activity not verified.
- No project found with ratings in multiple categories.

## Name

"fivehearts" had no hits in a limited search. Check GitHub, npm and extension stores before publishing.

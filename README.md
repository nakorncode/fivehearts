# fivehearts

The product is now a browser extension for YouTube Music: see [extension/](extension/README.md) and
[docs/VISION.md](docs/VISION.md). The text below describes the earlier native player, which is no longer
developed.

A personal YouTube Music player built around 1-5 heart ratings in several categories. A native Rust
desktop app with no web view, because the YouTube Music PWA uses too much memory and there is no
official desktop player.

Status: early. It runs from the source tree on Windows; there is no installer.

## What it does

- Searches YouTube Music and plays without ads, signed out.
- Keeps a local library, filled from search or from a public or unlisted playlist link.
- Rates songs from 1 to 5 hearts. 1 means "liked a little", not "disliked"; no hearts means not rated.
- Keeps separate hearts per category. `overall` is built in, and you can add your own.
- Filters the library by hearts, sorts by hearts, title, artist or your own order, and plays the result.
- Shuffles, repeats, and continues with YouTube Music radio when the queue ends.

Not there yet: popularity sorting, media keys, installation. See [docs/ROADMAP.md](docs/ROADMAP.md).

## Run

Put `yt-dlp.exe`, `deno.exe` and `mpv.exe` (or `mpv\mpv.exe`) in `.tools` at the root of the repository (or name another
folder in `FIVEHEARTS_TOOLS`), then:

```powershell
cargo run --release
```

Your library and hearts are in `%APPDATA%\fivehearts\library.json`; the previous version is kept beside
it as `library.bak`.

## How it is built

- Interface: Slint.
- Playback: mpv as a separate process, with the next stream prefetched.
- Catalog: rustypipe for search and radio, yt-dlp for streams.
- Account: none, so there are no cookies and no account to ban.

Risks: changes at YouTube can break playback until yt-dlp is updated, and this use is expected to break
YouTube's Terms of Service.

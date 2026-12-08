---
id: 01
status: done
blocked_by: []
owns: [spikes/gapless]
---

# Measure the wait at a track change

## Goal

`spikes/gapless/gap.mjs` plays radio tracks through mpv and prints the wait at each track change, with and without prefetch.

## Acceptance

- [x] `node spikes/gapless/gap.mjs prefetch` completes 5 track changes, prints each wait in ms and the median, and exits 0
- [x] `node spikes/gapless/gap.mjs baseline` does the same without prefetch

## Notes

- Plain Node 24, no dependencies. One file, about 120 lines.
- Tools are in `.tools/`: `yt-dlp.exe`, `mpv/mpv.exe`, `deno.exe` (add `.tools` to PATH for child processes). `spikes/playback/position.mjs` shows how to talk to the mpv pipe.
- Track ids: `yt-dlp --ignore-config --no-warnings --flat-playlist -I 1:6 --print id "https://music.youtube.com/watch?v=m9SMT5ipbxk&list=RDAMVMm9SMT5ipbxk"`.
- Start mpv with `--idle=yes --no-config --no-video --mute=yes --input-ipc-server=\\.\pipe\fivehearts-gap --log-file=<.tools>/gap.log`; prefetch mode adds `--gapless-audio=yes --prefetch-playlist=yes`; baseline adds `--ytdl-format=bestaudio --script-opts=ytdl_hook-ytdl_path=<.tools>/yt-dlp.exe` and `--prefetch-playlist=no`.
- prefetch mode: the direct address comes from `yt-dlp --ignore-config --no-warnings -f bestaudio --print urls <watch url>`. Load track 1 with `loadfile <url> replace`; while it plays, resolve track 2 and `loadfile <url> append`. If mpv gets HTTP 403, pass the `User-Agent` from yt-dlp's `http_headers` to mpv.
- baseline mode: load the watch URL of track 1, append the watch URL of the next.
- For each change: once the current track has `duration` and is playing, and the next one is appended, wait 5 s, then `seek <duration - 6> absolute`. The wait is the time from the `end-file` event of the old track to the first `playback-restart` event of the new one. Then check `time-pos` advances for 2 s before counting the change as a success.
- Any failure or a 60 s stall must exit non-zero with the reason. Always stop mpv on exit.
- The repository has no check command; the check is the two acceptance items.
- Run 2026-12-08: `baseline` exit 0, waits 8074, 8090, 9302, 9097, 9162 ms, median 9097 ms. `prefetch` exit 1: mpv got HTTP 403 on the direct googlevideo URL (ytdl_hook/curl) even after passing yt-dlp's User-Agent; plain curl on that URL returns 206.
- Lead: the 403 came from loading before `available_at`, not from headers; after waiting for it, `prefetch` exit 0 with five waits of 1 ms.

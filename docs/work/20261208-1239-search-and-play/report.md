---
work_item: 20261208-1239-search-and-play
created: 2026-12-08T13:07:35+07:00
---

# Report: the app can search and play songs

## Result

There is now a desktop player. It searches YouTube Music, shows the results in a table and plays them with pause, previous, next, seek and volume. While playing it used about 100 MB in all (app and mpv). Library, hearts, shuffle, repeat and radio are not there yet.

## Try it

1. Run `cargo run --release` in the repository.
2. Type a song or artist, press Enter, then double click a row.
3. After a few seconds you hear the song.

## Checked

- `cargo test` and clippy pass: ran.
- The smoke example searches, plays and skips: ran.
- The window has search, results and controls: ran, screenshot by `scripts/measure.ps1`.
- A person plays a song and hears it: person.

## Unsure choices

None.

## Undo

Revert the commits of this work item, newest first.

## Needs you

- Play a song and listen, also across a song change; nothing was heard during the run, which was muted.
- Try dragging the seek and volume sliders.
- `git push` when a remote exists; none is configured.

## Lessons

The review found three real faults in the engine that unit tests written by the same author had missed.

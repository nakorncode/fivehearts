---
work_item: 20261208-1235-stream-resolver
created: 2026-12-08T13:00:00+07:00
---

# Report: how the app will find songs and streams

## Result

The app will search and build radio lists with the rustypipe library and get playable streams from yt-dlp. rustypipe cannot deliver whole songs on its own today. The real app does not exist yet.

## Try it

1. Run `cargo run --release` inside `spikes/resolver`.
2. It prints search and radio results, then one line per track; `ok: 0/20` is the expected result and means the streams are refused after the first part.

## Checked

- rustypipe search and radio work signed out: ran.
- For 20 tracks, how many streams work, the time for each, and peak memory: ran, 0 of 20 with the default clients and 0 of 20 with the TV client.
- A research record and a decision record: read.

## Unsure choices

- rustypipe for search and radio. It has had no release since April 2025, its signature reading is already broken for the TV client, and it is GPL-3.0. If wrong, search moves to yt-dlp and takes a few seconds instead of a fraction of one.

## Undo

Revert the commits listed in `questions.md`, newest first.

## Needs you

- Decide whether a GPL-3.0 app is acceptable.
- `git push` when a remote exists; none is configured.

## Lessons

Checking only the first bytes reported success for streams that cannot be played. A stream test must fetch the whole file.

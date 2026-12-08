---
work_item: 20261208-1207-gapless-queue
created: 2026-12-08T12:30:00+07:00
---

# Report: track changes need no wait when the next song is prepared

## Result

A test script showed that preparing the next song while one plays removes the wait of about 9 seconds at each change. Jumping to a song that was not prepared still takes several seconds. The real app does not exist yet.

## Try it

1. Run `node spikes/gapless/gap.mjs prefetch` in the repository.
2. After a few minutes it prints five waits of a few ms and a median.

## Checked

- At least 5 track changes with prefetch, each followed by advancing playback: ran.
- Median wait with prefetch under 500 ms: ran, 1 ms.
- The figure without prefetch is reported: ran, median 9097 ms.
- A research record and a decision record hold the result: read.

## Unsure choices

None.

## Undo

Revert the commits of this work item, newest first: `git log --oneline` between `docs: open 20261208-1207-gapless-queue` and `docs: close 20261208-1207-gapless-queue`.

## Needs you

- Listening for a gap or click at a song change has not been done; it needs the real app or an unmuted run.
- `git push` when a remote exists; none is configured.

## Lessons

A first conclusion blamed request headers; the cause was the time the address becomes valid. The script has no timeout around yt-dlp calls, so it can hang.

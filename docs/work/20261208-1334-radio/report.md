---
work_item: 20261208-1334-radio
created: 2026-12-08T13:41:00+07:00
---

# Report: Keep playing with radio when the list ends

## Result

When the queue reaches its last song, the player adds songs from the YouTube Music radio of that song
and goes on. Repeat all keeps to your own list. There is no separate autoplay switch.

## Try it

1. Run `cargo run --release`, search and double click the last row.
2. Let the song end: another song starts by itself.

## Checked

- Checks pass, with queue tests: ran, format, clippy and tests
- The smoke run plays past the end of a one-song queue: ran, repeated after the review fixes

## Unsure choices

None.

## Undo

Revert the commits of this work item, from its close commit back to the commit that opened it.

## Needs you

None.

## Lessons

None.

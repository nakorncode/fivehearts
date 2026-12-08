---
work_item: 20261208-1325-shuffle-repeat
created: 2026-12-08T13:33:00+07:00
---

# Report: Shuffle and repeat

## Result

The player can shuffle the queue and repeat the whole queue or one song. A layout warning that could
have crashed the window is gone. The two settings are forgotten when the app closes.

## Try it

1. Run `cargo run --release`, search and double click a song.
2. Press Shuffle, then Next: another song than the following row plays.
3. Press the repeat button until it reads "Repeat: one" and let the song end: it starts again.

## Checked

- Checks pass, with queue tests: ran, 43 library and 5 program tests
- Shuffle and repeat buttons show their setting: read, buttons seen in a screenshot, not clicked
- The smoke run passes: ran, including a repeat-one loop and a shuffled Next
- No layout warning in the build: ran, release build

## Unsure choices

None.

## Undo

Revert the commits of this work item, from its close commit back to the commit that opened it.

## Needs you

Click Shuffle and Repeat once.

## Lessons

None.

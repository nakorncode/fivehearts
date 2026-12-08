---
work_item: 20261208-1401-filter
created: 2026-12-08T14:08:00+07:00
---

# Report: Filter the library by hearts and play the result

## Result

The library can show only songs with at least so many hearts in the chosen category, or the songs not
rated yet. Play all plays what is shown, and double click starts from a song.

## Try it

1. Run `cargo run --release`, open Library and choose "3 hearts or more".
2. Press Play all: only the shown songs play.

## Checked

- Checks pass, with filter tests: ran, format, clippy and tests
- Filtering and Play all in the window: ran with posted clicks; the review fix for a rated song joining a filtered list was read only

## Unsure choices

None.

## Undo

Revert the commits of this work item, from its close commit back to the commit that opened it.

## Needs you

None.

## Lessons

None.

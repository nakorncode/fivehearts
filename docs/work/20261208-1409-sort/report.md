---
work_item: 20261208-1409-sort
created: 2026-12-08T14:20:00+07:00
---

# Report: Sort the table

## Result

Clicking the Title, Artist or Hearts header sorts the table, a second click reverses it and a third
returns to your own order, which Move up and Move down change. The README now describes the app. The sort
is forgotten when the app closes, and rows cannot be dragged.

## Try it

1. Run `cargo run --release`, open Library and click the Hearts header: most liked first.
2. Click it twice more, select a song and press Move up.
3. Close and reopen: the new order is kept.

## Checked

- Checks pass, with sort, header, Thai order and move tests: ran, format, clippy and tests
- Header clicks sort and Move up and down change the saved order: ran with posted clicks for the hearts header and Move up
- README says what the app does: read

## Unsure choices

None.

## Undo

Revert the commits of this work item, from its close commit back to the commit that opened it.

## Needs you

None.

## Lessons

None.

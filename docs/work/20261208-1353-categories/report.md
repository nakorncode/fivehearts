---
work_item: 20261208-1353-categories
created: 2026-12-08T14:00:00+07:00
---

# Report: Heart categories

## Result

You can create your own heart categories beside `overall` and rate the same song differently in each.
A chooser picks which category the hearts show. A category can be removed only while nothing is rated
in it. Categories cannot be renamed.

## Try it

1. Run `cargo run --release`, type a name such as Calm in "New category" and press Add category.
2. Rate a song, then choose `overall` again: its hearts there are unchanged.

## Checked

- Checks pass, with category tests: ran, format, clippy and tests
- Create, switch and rate without changing `overall`: ran for switching and rating with posted clicks; typing a new name is covered by a test only, so a person should try it

## Unsure choices

None.

## Undo

Revert the commits of this work item, from its close commit back to the commit that opened it. Category
ratings stay in the library file.

## Needs you

Type a new category name and press Add category once.

## Lessons

Posted clicks work but posted text does not reach the window.

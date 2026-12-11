---
work_item: 20261211-1030-loved-date
created: 2026-12-11T10:45:00+07:00
---

# Report: the date a song was loved

## Result

A song's first hearts in a category are now dated. Export, import and sync carry the dates. Ratings
given before have none.

## Try it

1. Rebuild and reload, rate a song, then Export ratings and look at `loved` in the file.

## Checked

- Dates through change, clear, rename, delete, export, import and sync: ran.
- Libraries without dates behave as before: ran.

## Unsure choices

- Sync carries the dates, so it holds roughly half as many songs, still over a thousand.

## Undo

Revert the commits of this work item. Stored `loved` parts are then ignored.

## Needs you

None.

## Lessons

None.

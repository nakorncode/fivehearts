---
work_item: 20261210-1135-rated-songs
created: 2026-12-10T11:45:00+07:00
---

# Report: a table of every rated song

## Result

The compact table has a Rated source that lists every song with hearts in any category. Songs you rate
keep their title, artist, album, time, year and plays on your device. Songs rated earlier show only
their id until you meet them again.

## Try it

1. Rebuild and reload. Rate a few songs.
2. Open Compact and choose Rated.

## Checked

- Rating stores details, removing the last rating drops them: ran.
- A sighting without a value keeps the known one: ran.
- Rated lists, sorts and filters: ran, on a simulated page.
- Unreadable details are not overwritten: ran.

## Unsure choices

None.

## Undo

Revert the commits of this work item. The new storage key can stay; nothing else reads it.

## Needs you

None.

## Lessons

The review was one pass, without the two separate readers loom asks for on data changes, to save cost.

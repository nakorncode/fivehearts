---
work_item: 20261210-1100-compact-view
created: 2026-12-10T11:10:00+07:00
---

# Report: a compact song table

## Result

A Classic and Compact switch sits at the top of YouTube Music. Compact shows the queue or the current
page as a table with title, artist, album, time and hearts, which can be sorted and filtered, played and
rated. It was not styled beyond what is needed.

## Try it

1. Run `npm --prefix extension run build` and reload the extension.
2. Play a song, then click Compact. The queue appears as a table.
3. Click a header to sort, type to filter, click an album name or the play button.

## Checked

- Parsers for queue and list data: ran, tests.
- Sorting and filtering: ran, tests.
- Compact tab, rating in the table, classic hides it: ran, on a simulated page.
- `npm --prefix extension run check` passes: ran, 64 tests.

## Unsure choices

None.

## Undo

Revert the commits of this work item.

## Needs you

- Try the view on the live site; only navigation, play clicks and page hiding were tried there.

## Lessons

None.

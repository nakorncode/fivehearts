---
work_item: 20261210-1245-similar-links
created: 2026-12-10T13:00:00+07:00
---

# Report: links to pages about similar songs

## Result

Each table row has three links: Music-Map for artists like the first named one, the song on Last.fm,
and a web search for songs like it. The song and artist names reach a site only when you click.

## Try it

1. Rebuild, reload, open Compact and click the links of a row.

## Checked

- Names are encoded, and rows without a title or artist have no links: ran.
- Music-Map answered a real request during research. The Last.fm address was not verified.

## Unsure choices

- The Last.fm link ships with an unverified address pattern.

## Undo

Revert the commits of this work item.

## Needs you

Click the Last.fm link once; say if it leads nowhere. A band name with "&" is cut at the "&".

## Lessons

None.

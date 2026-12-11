---
work_item: 20261211-1100-browse-and-play
created: 2026-12-11T11:30:00+07:00
---

# Report: browse by hearts and play

## Result

The menu has a Browse page: category, lowest and highest hearts, sort order and Fetch and play. The
chosen songs replace YouTube Music's queue. No playlist is saved to the account.

## Try it

1. Rebuild and reload, rate a few songs, open the logo menu, then Browse and Fetch and play.

## Checked

- Selection, sort orders, gone songs and queue replacement: ran in tests.
- The built extension on a local stand-in page: ran, screenshot looked at.
- The queue steps on the live site: ran with a hand-loaded copy of the module, before the review fixes.
- The installed extension on the live site, and more than 200 songs: not run.

## Unsure choices

None.

## Undo

Revert the commits of this work item.

## Needs you

Try it with your own ratings. It rests on undocumented parts of YouTube Music that may change.

## Lessons

The live site left the queue position stale, which the local stand-in did not show.

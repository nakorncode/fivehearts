---
work_item: 20261211-0922-local-details
created: 2026-12-11T11:00+07:00
---

# Report: keep song title, artist and album on this device

## Result

The title, artist and album of each song that a Play by hearts fetch returns are now stored in the
browser, under their own key. They never enter the library, the sync or the export, so they are kept
on this device only. A fetch never blanks a name it already has.

## Try it

1. Rebuild the extension and reload it in Chrome.
2. Play songs by hearts once. The details are stored on this device; nothing is shown yet (the song table is R43).

## Checked

- The details key, the sync and export output without details: tests.
- Broken or missing storage reads as empty, and a failed write does not stop the play: tests.
- Fetched names fill and replace stored names, and an empty field keeps the stored one: tests.
- Play by hearts stores what it fetches, and the play itself is unchanged: tests and the browser test.
- Review pass, with one fix: an id such as "constructor" was read as a stored song (fixed, with a test).

## Unsure choices

- The details are kept on this device only, which the owner has not answered. The roadmap proposed it.

## Undo

Revert the commits of this work item, newest first. Stored details are then ignored and can be removed by hand.

## Needs you

Confirm that details kept on this device only is what you want.

## Lessons

A plain object used as a map reads ids such as "constructor" from its prototype; use own-key checks.

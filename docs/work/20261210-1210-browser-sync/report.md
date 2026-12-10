---
work_item: 20261210-1210-browser-sync
created: 2026-12-10T12:40:00+07:00
---

# Report: sync hearts and categories between devices

## Result

More has a "Sync with browser account" checkbox, off by default. Hearts and categories then travel
through your Chrome or Edge account sync. It has not been tried in a real browser or on two devices.

## Try it

1. Rebuild and reload the extension on two devices signed in to the same browser account.
2. Turn the checkbox on in both, rate a song on one and look at the other.

## Checked

- Merging, splitting, limits, failures and a replaced copy: ran, with a fake sync store.
- The relay between the page and the real browser store: not run.

## Unsure choices

- A removal is recorded and something merely missing is kept, so a removed rating can come back.
- Two devices writing at the same moment can revert a heart level or delete a re-added rating. Fixing
  that needs versions or timestamps in the stored data.

## Undo

Revert the commits of this work item. The extension then drops the storage permission.

## Needs you

Try it on two devices. Unpacked copies may need the same extension id to share data (unverified).

## Lessons

The first merge rule treated "missing" as "deleted" and could have erased ratings; the readers caught it.

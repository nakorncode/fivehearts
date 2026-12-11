---
work_item: 20261211-0930-hearts-only
created: 2026-12-11T09:45:00+07:00
---

# Report: only hearts, categories, backup and sync

## Result

The compact view, similar links, keep playing, list sort and filter, Queue shown, the preset box and
the whole native Rust player are gone. Hearts, categories, export, import and sync work as before.

## Try it

1. Rebuild and reload the extension.

## Checked

- `check` and `e2e`: ran.
- Live site: not run.

## Unsure choices

None.

## Undo

Revert the commits of this work item.

## Needs you

Untracked leftovers of the native player (`target/`, `spikes/`, `.tools/`) are still on disk. Delete
them by hand if you want the space back.

## Lessons

None.

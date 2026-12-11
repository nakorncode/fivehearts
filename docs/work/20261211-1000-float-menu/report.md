---
work_item: 20261211-1000-float-menu
created: 2026-12-11T10:20:00+07:00
---

# Report: floating button and category menu

## Result

A round placeholder logo sits at the bottom right beside the playing song's hearts. Its menu chooses
the active category, creates, renames and deletes categories, and holds export, import and sync.

## Try it

1. Rebuild and reload, then click the logo.

## Checked

- Choosing, renaming, deleting, opening and closing: ran, on a simulated page.
- The built extension and the open menu: ran in Chromium on a local page, screenshot looked at.
- Live site: not run.

## Unsure choices

None.

## Undo

Revert the commits of this work item.

## Needs you

Look at it on the live site. After a rename, ratings made on another device under the old name before
it syncs may be hidden or dropped (suspected, not shown).

## Lessons

One review pass instead of two readers, to save cost.

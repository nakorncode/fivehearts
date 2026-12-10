---
work_item: 20261210-1150-categories-presets
created: 2026-12-10T12:00:00+07:00
---

# Report: remove categories and suggested categories

## Result

A category can be removed, with its ratings, after a question. A user with no categories sees a small
box once that offers fun, slow, deep meaning and focus.

## Try it

1. Rebuild and reload. Open More, choose a category, click Remove category.

## Checked

- Removing drops only that category's ratings: ran.
- The button asks first: ran.
- The box adds the ticked suggestions once: ran, on a simulated page.

## Unsure choices

- Removing a category deletes its ratings. If they should be kept hidden instead, this must change
  before people rely on it.

## Undo

Revert the commits of this work item. Ratings removed by the button do not come back.

## Needs you

None.

## Lessons

One review pass instead of two readers, to save cost.

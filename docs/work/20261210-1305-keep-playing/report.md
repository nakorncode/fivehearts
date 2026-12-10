---
work_item: 20261210-1305-keep-playing
created: 2026-12-10T13:15:00+07:00
---

# Report: keep playing past "still listening?"

## Result

More has a "Keep playing" checkbox, off by default. When on, the extension answers the dialog and
resumes the player. It has not been seen working against the real dialog.

## Try it

1. Rebuild, reload, turn on Keep playing and leave music running for a long time.

## Checked

- A shown dialog is answered, a hidden one is left alone, and off does nothing: ran, on a simulated page.
- The real dialog: not run.

## Unsure choices

- The dialog's markup comes from another project's script and is unverified.

## Undo

Revert the commits of this work item.

## Needs you

Say if the dialog still appears with the checkbox on.

## Lessons

None.

---
work_item: 20261211-0920-plain-labels
created: 2026-12-11T10:30+07:00
---

# Report: plainer labels, Overall, hearts tabs and shuffle default

## Result

The browse entry reads "Play by hearts" and its back button reads "‹ Back". The default category shows as
"Overall", and its stored key stays `overall`. The hearts filter has Between and Exactly tabs. The sort
defaults to Shuffle, with plainer names. A small chip beside the hearts shows the active category.

## Try it

1. Rebuild the extension (`npm --prefix extension run build`) and reload it in Chrome.
2. Open the logo menu and choose Play by hearts. The default is Between 1 to 5 and Shuffle.
3. Switch to Exactly and pick one value; the song count changes to match.

## Checked

- Sort labels and their order: test in the play tests.
- Menu texts, tabs, default sort and chip: test in the menu tests.
- Browser test with the new labels: ran, and the screenshot of the browse page was looked at.
- Review pass: the stored key, Exactly as one value for both bounds, and the redraws of the chip.

## Unsure choices

- Between is the default tab. Exactly uses 5 as its starting value.
- The button "Fetch and play" keeps its text, because the roadmap row does not name it.

## Undo

Revert the commits of this work item, newest first: the browser test, the menu, the sort labels and the plan.

## Needs you

Look at the browse page on the live site. The check was on a local page only.

## Lessons

None.

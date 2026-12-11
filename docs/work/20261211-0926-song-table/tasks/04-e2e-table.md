---
id: 04
status: open
blocked_by: [03]
owns: [extension/e2e/extension.test.ts]
---

# Browser test for the song table

## Goal

The browser test opens the table from the Play by hearts page, checks its rows, selects one song and plays it.

## Approach

Add one test after the Play by hearts test. Rate two songs as the existing test does, open the menu, open Play by
hearts, then click Show songs. Expect two rows and the title of the first rated song in the table (the fixture's
details come from the fake queue fetch). Select the first row, expect the Play selected button to read "Play
selected (1)", click it, and expect the queue to hold that one song. Save a screenshot as songs.png. Keep every
other test unchanged.

## Acceptance

- [ ] `npm --prefix extension run e2e` passes, with one more test than before.
- [ ] The screenshot extension/e2e/screenshots/songs.png is saved by the run.

## Notes

The lead looks at the screenshot after this task.

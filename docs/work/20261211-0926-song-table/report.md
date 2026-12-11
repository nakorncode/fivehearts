---
work_item: 20261211-0926-song-table
created: 2026-12-11T11:40+07:00
---

# Report: song table with row selection

## Result

Show songs on the Play by hearts page opens a near full-screen table of the songs that the form selects.
It shows the title, artist and album of each song, and its hearts in each category. Rows can be checked,
and Play selected or Play all matching plays them with the form's sort. The table pages 100 songs at a time.

## Try it

1. Rebuild the extension and reload it in Chrome.
2. Open the logo menu, choose Play by hearts, then Show songs. Check a few rows and press Play selected.

## Checked

- Rows, paging, select all and selection kept across pages: unit tests.
- The table, its close with Close and Escape, and the details request for untitled rows: unit tests.
- Show songs, Play selected and the queue it makes: browser test, and the screenshot of the table was looked at.
- Review pass with no findings.

## Unsure choices

- Paging instead of virtual scrolling (100 songs a page). The roadmap left the choice open.
- Selection starts empty each time the table opens.

## Undo

Revert the commits of this work item, newest first. The table disappears; stored details stay on the device.

## Needs you

Try it with a large library on the live site. The check used a small fixture.

## Lessons

Keep the table's session counter so that a late details answer from an earlier opening is ignored.

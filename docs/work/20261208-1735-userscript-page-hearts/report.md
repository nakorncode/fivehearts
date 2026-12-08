---
work_item: 20261208-1735-userscript-page-hearts
created: 2026-12-08T18:00:00+07:00
---

# Report: Check the hearts on album, artist and home pages

## Result

The hearts show on the album, artist and home pages wherever a page lists songs as rows. On the home page, each of 20 song rows got a set of five hearts. On an album page, each of 30 rows did. On an artist page, each of 5 rows did. No code changed.

The album and the artist were reached through the app's own links, so the page kept the script without a reload. The album link opens as a playlist page, and the check ran on that route.

Not checked: the card shelves on the home page (album and playlist cards), which are not song rows. Per D2 they show no hearts, and no card was counted.

## Try it

1. Open music.youtube.com, and open one album from a shelf and one artist page.
2. On each page, every song row shows five hearts. Click nothing on the rows to keep playback as it is.

## Checked

- Home page: 20 song rows, 20 with a hearts control, 5 buttons each. Ran on the real page, with the script pasted into the tab.
- Album page, reached from the home page: 30 song rows, 30 with a hearts control, 5 buttons each. Ran.
- Artist page, reached from the album page: 5 song rows, 5 with a hearts control. Ran.
- No heart and no song link was clicked. After the checks the player was cued with an empty title, and the local library held no rated songs. Ran.
- Page errors were not read in this check; the R25 local check read 0 page errors for the same script.

## Unsure choices

- None. The item has four assistant decisions (D1 to D4), and none is proposed, so there is no `questions.md`.
- The layout of the hearts on these pages was not looked at. No screenshot was taken.

## Undo

No code changed, so there is nothing to revert in the code. To undo the record, revert `docs: close` and `docs: open` (`6e07492`), newest first.

## Needs you

- person: open one album and one artist page, and look at the hearts on the rows.
- No command to run: the repository has no git remote, so nothing to push.

## Lessons

- The whole script must be pasted into the page for each browser check, because the page blocks a script element. Moving between pages inside the app, by clicking the app's own links, avoids pasting it again.

---
id: 01
status: blocked
blocked_by: []
owns: [userscript/fivehearts.user.js, extension/fivehearts.js]
---

# Add the shown rows to the end of the queue

## Goal

On a playlist or search page, a "Queue shown" button adds each shown row to the end of YouTube Music's queue, in the order the rows are on the page.

## Acceptance

- [x] A "Queue shown" button sits in the bottom panel, next to the other controls, with `stopPropagation` on its click
- [x] The button clicks only each row's "Action menu" and then the item whose text is exactly "Add to queue"; it never clicks Like or Dislike
- [x] Hidden rows (`style.display` set to `none` by R21) are skipped
- [x] A row whose menu or item is not found is counted as failed and the loop goes on
- [x] The button label shows the count added and the count failed when the loop ends
- [x] `node --test userscript/test/fivehearts.test.js` still passes
- [x] `node extension/build.js` runs, and `node --test extension/test/extension.test.js` passes
- [x] `node --check userscript/fivehearts.user.js` passes
- [ ] Browser: the queue shows the shown songs in the shown order after the button runs. Not met, see Notes

## Notes

Reopened after being set aside. The owns list was widened to `extension/fivehearts.js`, because the R23 test compares that copy with the userscript.

Build (work-in-progress commit `ace933e` on this branch, not merged): the button and loop are in `userscript/fivehearts.user.js`, and `extension/fivehearts.js` was rebuilt. Checks: `node --check` passed; userscript tests 28 of 28 passed; extension tests 4 of 4 passed.

Browser check, on the playlist page, with the "Rated" filter showing two rows that were rated for the test. Both ratings were removed afterwards, and playback was paused:

- The button reported "Queued 2, failed 0", and the Like states did not change.
- The page then changed to a watch page, and the playing song was one of the two test songs.
- The queue had 51 items. The second test song was at its front; the first test song was not in the queue at all.

Reading: the first "Add to queue" appears to start playback when nothing is playing. That changes the page and the queue, so the order is lost. Not checked: whether the same happens when something is already playing.

Earlier attempts, kept for the record: `movie_player.loadPlaylist` stored three ids but did not switch songs (twice).

Blocked after the browser check, so set aside again by the autopilot run. Options for the owner: first start playing the first shown song so the queue is built from it, or accept that the first add plays and the queue is rebuilt. This needs a choice the run does not make.

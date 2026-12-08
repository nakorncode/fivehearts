---
id: 01
status: open
blocked_by: []
owns: [userscript/fivehearts.user.js, extension/fivehearts.js]
---

# Add the shown rows to the end of the queue

## Goal

On a playlist or search page, a "Queue shown" button adds each shown row to the end of YouTube Music's queue, in the order the rows are on the page.

## Acceptance

- [ ] A "Queue shown" button sits in the bottom panel, next to the other controls, with `stopPropagation` on its click
- [ ] The button clicks only each row's "Action menu" and then the item whose text is exactly "Add to queue"; it never clicks Like or Dislike
- [ ] Hidden rows (`style.display` set to `none` by R21) are skipped
- [ ] A row whose menu or item is not found is counted as failed and the loop goes on
- [ ] The button label shows the count added and the count failed when the loop ends
- [ ] `node --test userscript/test/fivehearts.test.js` still passes
- [ ] `node extension/build.js` runs, and `node --test extension/test/extension.test.js` passes
- [ ] `node --check userscript/fivehearts.user.js` passes

## Notes

Reopened after being set aside. The owns list was widened to `extension/fivehearts.js`, because the R23 test compares that copy with the userscript, and it is rebuilt by `node extension/build.js` after the change. Use Node built-ins only. Write in English. The browser run is done by the lead, not by this task.

Earlier attempts, kept for the record: `movie_player.loadPlaylist` stored three ids but did not switch songs (twice). The earlier survey found 51 items in the queue.

Run each check once at the end, with the output sent to `target/r22-*.log`, and record in this file what each showed.

---
work_item: 20261208-1518-userscript-list-hearts
created: 2026-12-08T15:27:00+07:00
---

# Report: Show 1-5 hearts on each song in YouTube Music's lists

## Result

On music.youtube.com the userscript now shows the five-heart control on each song in a playlist, in search results and in the queue, not only on the song that is playing. A click in any of them sets the hearts for that song everywhere on the page, and the rating is kept in the browser as before. Not done: categories, sorting and filtering (R20 and R21). Album, artist and home pages were not checked. The script has not been run in a userscript manager.

## Try it

1. Install a userscript manager such as Tampermonkey and add `userscript/fivehearts.user.js` from this repository. The manager was not tried; the script was pasted by hand into one browser tab.
2. Open a playlist on music.youtube.com. Each song row shows five hearts at its right end. Click the third heart: three hearts fill. Click it again: they empty.
3. Search for a song, or open the queue. Its hearts show in the same way. A rating set in one row shows in the other rows of the same song, and in the player bar when that song is playing.

## Checked

- `node --test userscript/test/fivehearts.test.js` passes, covering the song id from a watch link with and without a `list` parameter, a link with no `v`, the first link with a `v` in a list of hrefs, and a queue item's `data.videoId` that is missing or empty: ran, 15 of 15 pass (`target/r19-test.log`).
- `node --check userscript/fivehearts.user.js` passes: ran.
- On the playlist page, every row with a song id shows five hearts; a click sets the hearts in that row, in the other rows of the same song, and in the player bar: ran in Chrome. 92 of 99 rows had a control and each control matched its row. A click set 2 in the row and in storage. The player bar was checked on the queue (see below), and the same-song rows on search.
- On the search page, rows with a song id show hearts; a click on a row's hearts does not change the playing song: ran in Chrome. 10 of 31 rows had a control; a click did not reach the row; a song listed twice updated both rows. The search page has no player, so the playing song was not compared there.
- In the queue, items show hearts; a click on them sets the hearts and does not change the playing song: ran in Chrome. All 51 queue items had a control. A click on the playing item set 4 in the item, the player bar and storage; the playing song did not change; the click did not reach the item.
- After a page reload, the hearts set in the browser show again on the same rows: ran in Chrome. The playlist showed 4 hearts on a song rated earlier, straight after loading, with no click.
- `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` still pass: ran. 73 tests passed, 0 failed (`target/r19-cargo-test.log`).
- Review of the change against the spec: pass, by the reviewer (`review.md` of this work item, removed at close, kept in git history).

## Unsure choices

- Queue items take their song id from `data.videoId`, a property of YouTube's own component and not a documented API. If YouTube renames it, queue items lose their hearts, and the playlist and search rows keep working.
- The reset of the bar's drawn state moved from the refresh function into the click handler. Done the other way, the page's observer would loop forever. The reviewer checked the change.
- Album, artist and home pages get the control on any row with a song id (decision D8). They were not checked; reverting the commits removes it.
- Only a single `click` is stopped, so a double-click on a heart can still reach the row and might start the song. The reviewer recorded this as accepted debt; the browser run did not show it.
- The page is rescanned on every DOM change. The cost was not measured.

## Undo

Revert the commits of this work item, newest first, from its close commit back to the commit that opened it (`cf8ddae`). In order: `docs: close`, `docs: record review` (`82b7255`), `feat: show 1-5 hearts on playlist, search and queue rows` (`37cf45c`), `docs: record the R19 list survey in the spec` (`b7e311e`), and `docs: open` (`cf8ddae`). The roadmap row returns to `not started` with the revert. Ratings stored in the browser stay under `fivehearts.library.v1` and are ignored by an older script.

## Needs you

- Install the script in a userscript manager and try the three steps of "Try it".
- Decide whether a double-click on a heart should also be stopped. This is a small change to the same handler.
- Check the look on your own screen. The check here was one screenshot of the playlist.

## Lessons

- The R18 selectors did not cover the playlist, search or queue. Survey every list in the browser before writing the spec, and check the data the queue uses, not only the DOM.
- Each browser check pasted the whole script again after every full page load. A short loader would make these checks cheaper.

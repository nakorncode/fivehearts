---
work_item: 20261208-1512-userscript-current-hearts
created: 2026-12-08T15:45:00+07:00
---

# Report: Show 1-5 hearts for the song that is playing on YouTube Music

## Result

A userscript for music.youtube.com shows five hearts in the player bar for the song that is playing. A click
sets that level, a click on the current level clears it, and the rating is kept in the browser's local storage
under `fivehearts.library.v1`. Lists, categories, sorting, filtering and packaging are not in this item.

## Try it

1. Install a userscript manager such as Tampermonkey and add `userscript/fivehearts.user.js` from this repository.
   The manager was not tried; the script was run by hand in one tab.
2. Open a song on music.youtube.com and let it play.
3. Click the third heart in the player bar: three hearts fill. Click it again: the hearts empty.
   Click the fourth heart, reload the page: four hearts show.

## Checked

- `node --test userscript/test/fivehearts.test.js`: 13 of 13 pass. Ran.
- `node --check userscript/fivehearts.user.js`: passes. Ran.
- `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test`: pass. Ran; the Rust code did not change.
- In a browser tab with the script injected by hand: five hearts appear in the player bar; a stored rating of 4
  showed after a reload; clicks set 2 and cleared it again; the URL stayed on the watch page. Ran.
- Review found a wrong-shape stored value that could be overwritten; fixed and tested. Ran.

Not checked: a page with no song playing, a real userscript manager, and any language other than English.

## Unsure choices

None.

## Undo

Revert the commits of this work item, newest first, from its close commit back to the commit that opened it
(`6c789ba`). The roadmap row returns to `not started` with the revert. Stored ratings in the browser stay in
that browser's local storage and are ignored by an older script.

## Needs you

- Install the script in a userscript manager and try the three steps of "Try it".
- Check that the hearts look right on your screen.

## Lessons

- The live page did not match the selector in the spec. Check selectors in the browser before writing them down.
- A click inside a host page can trigger the host's own navigation. The control stops click propagation.

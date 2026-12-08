---
work_item: 20261208-1532-userscript-categories
created: 2026-12-08T15:33:00+07:00
---

# Report: Named heart categories next to overall

## Result

On music.youtube.com a song can now hold hearts in several categories. Besides `overall`, the owner can add named
categories, such as "Calm". A chooser in a small panel above the player bar, at the bottom right, picks the
category, and the hearts on the bar and on every playlist, search and queue row show and set that category.
Ratings in one category do not change another. Not done: removing or renaming a category, sorting and filtering by
category (R21), and export (R15).

## Try it

1. Open a song on music.youtube.com with the userscript running. The userscript manager was not tried; the script
   was pasted by hand into one browser tab.
2. In the panel at the bottom right, click "New category", type `Calm` and press OK. The chooser now lists
   `overall` and `Calm`, and `Calm` is selected.
3. Click the third heart: three hearts fill. Choose `overall` in the chooser: the hearts show that category's own
   value, which is empty for this song. Choose `Calm` again: three hearts show.
4. Reload the page: the chooser still shows `Calm`, and a playlist row rated in `Calm` shows its hearts.

## Checked

- `node --test userscript/test/fivehearts.test.js` covers `addCategory`, `categoryNames`, the isolation of ratings
  between categories, and `load` refusing a non-string category entry: ran, 20 of 20 pass (`target/r20-test-lead.log`).
- `node --check userscript/fivehearts.user.js` passes: ran.
- In a browser tab, with the script pasted by hand: the chooser lists `overall`; a new category made through the
  prompt is listed and selected; a name in use, in a different case, gives the in-use alert and leaves the list
  alone; 3 hearts set in `calm` leave `overall` at 0; switching between the two shows each value; the rating is
  stored under `calm` only; the playing song did not change: ran.
- After a page reload, the chooser shows the saved category, and a playlist row rated in `calm` shows 3 hearts:
  ran in Chrome.
- Screenshot: the panel shows the hearts, the chooser and the "New category" button, and it covers only the bottom
  row of the queue: ran.
- `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` still pass: ran by a tester,
  73 tests passed, 0 failed (`target/r20-cargo-test.log`).
- Review of the change against the spec: pass, by the reviewer (`review.md` of this work item, removed at close,
  kept in git history).

## Unsure choices

- The chooser sits in a floating panel above the player bar (decision D3, a proposal). It covers the bottom row
  of the queue list. The reviewer also noted that keys pressed while the chooser has focus may trigger YouTube
  Music's own shortcuts; this was not checked.
- Categories cannot be removed or renamed yet (D8). A mistaken category stays until the next item.
- The chosen category is stored in this browser only, under `fivehearts.category.v1`.
- Two tabs can overwrite each other's saves, because each tab holds its own copy of the library. Ratings already
  behaved this way under R18.

## Undo

Revert the commits of this work item, newest first, from its close commit back to the commit that opened it
(`d56a8eb`). In order: `docs: close`, `docs: record review` (`c102659`), `feat: add named heart categories and a
chooser in the player bar` (`fd06fa5`), and `docs: open` (`d56a8eb`). The roadmap row returns to `not started`
with the revert. Stored ratings and the chosen category stay in the browser's local storage; an older script
ignores them.

## Needs you

- Install the script in a userscript manager and try the four steps of "Try it".
- Decide whether the panel's position over the bottom queue row is acceptable. Moving it means a layout decision.
- Check the keyboard: focus the chooser and use the arrow keys, to see whether YouTube Music's shortcuts react.

## Lessons

- A broad button selector in `draw` matched the new "New category" button and overwrote its label. The browser
  check caught it before review. Select the specific buttons when a control holds more than one kind.
- The R18 control had been placed below the visible part of the player bar, and nobody had looked at it in a
  screenshot. Check every new control's position on screen before the review.

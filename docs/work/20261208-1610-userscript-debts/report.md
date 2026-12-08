---
work_item: 20261208-1610-userscript-debts
created: 2026-12-08T17:30:00+07:00
---

# Report: Close the userscript debts from R19 to R21

## Result

The userscript's page code closes the debts left by R19 to R21. A double-click, press or key press on a heart no longer reaches the row or the player bar. Keys pressed in the bottom panel no longer reach YouTube Music's own shortcuts. A change to the library or the category made in another tab is read at once. A row that YouTube re-renders keeps its place under "Playlist order". The sort, filter, New category, export and import controls move into a "More" group that starts hidden; the category select and the five hearts stay visible.

Not done: moving the panel off the lowest visible rows (withdrawn; it needs a layout decision). The browser checks ran on a local test page that mirrors YouTube Music's element names, not on YouTube Music itself.

## Try it

1. Open a playlist on music.youtube.com, with a song that is not playing. Double-click its heart on the row. The song must not start.
2. Click "More" in the bottom panel. The sort and filter selects, New category, Export and Import appear. Click "More" again to hide them.
3. Open the same playlist in a second tab and set a heart on a row there. Look at the first tab: the row shows the new heart without a reload.

## Checked

- Node tests: userscript 36 of 36 pass; extension 4 of 4 pass; `node --check` exit 0. Ran by the implementer and the reviewer.
- Browser, on a local test page (`http://127.0.0.1:8765/test.html`, scratchpad `r25-test.html`): dblclick, pointerdown and mousedown on a row heart did not reach the row (0 of 3 each), and did reach it on the row title (1 each); the same events on a panel heart did not reach the player bar; keydown and keyup on the panel did not reach `document`; a storage event with the library key showed the stored value (4), a storage event with key `null` showed the new value (2), and the restored value showed (0); a replaced row kept its place (`a,b,c` before and after); the More group started hidden, showed and hid again, and the hearts and category select stayed outside it; page errors 0. Ran.
- Review of the change against the spec: pass (`review.md` of this work item, removed at close, kept in git history).
- Cargo, by a tester run: `cargo fmt --check` exit 0; `cargo clippy --all-targets -- -D warnings` exit 0; `cargo test` 65, 8 and 0 tests passed. Ran, one command at a time.

## Unsure choices

- D5 (proposal): the More group starts hidden. Cost: the owner sees sort and filter after one click. The question is in `questions.md`.
- Not run: the order check was not run against the code before this change, so it is not shown that the old code moved a replaced row to the end.
- Not looked at: the layout of the More group inside the panel. No screenshot was taken.
- A song that appears twice in one list shares one index, so the two rows keep the order they have on the page.

## Undo

Revert the commits of this work item, newest first, from its close commit back to the commit that opened it (`e483e88`). In order: `docs: close`, `docs: record review` (`c36a7c9`), `fix: close the userscript debts from R19 to R21` (`53f36db`), and `docs: open` (`e483e88`). The roadmap row returns to `not started` with the revert of `docs: open`.

## Needs you

- person: try the three steps of "Try it" in Chrome or Edge, and look at the More group's layout.
- Decide the proposal D5, or accept it. See `questions.md`.
- No command to run: the repository has no git remote, so nothing to push.

## Lessons

- Pasting the whole userscript into YouTube Music for each browser check is slow and long. A local test page served from the scratchpad, with the script loaded by a script tag, is a cheaper check for event and storage behaviour. The real-page checks still need the paste.

---
id: 01
status: done
blocked_by: []
owns: [userscript/fivehearts.user.js, extension/fivehearts.js]
---

# Fix the four debts and add the More group

## Goal

The page code of the userscript fixes the debts of the spec: a double-click on a row's heart, keys in the panel, two tabs, re-rendered rows, and the panel's width.

## Acceptance

- [x] `addRowControl` and `ensureControl` stop `dblclick`, `pointerdown` and `mousedown` at their own element, in addition to the existing `click` stop
- [x] The bottom panel stops `keydown` and `keyup` at its own element
- [x] `window` listens for `storage`. The handler returns at once when `store` is `null`, or when `event.key` is neither `STORAGE_KEY`, `CATEGORY_KEY` nor `null`. Otherwise it sets `state.library` and `state.ok` from `load(store)`, sets `state.category` with `readCategory(store, state.library)`, sets `state.drawnId = undefined`, and calls `refreshAll()`
- [x] `originalIndex` is a `WeakMap` from list container (`row.parentElement`) to a `Map` from song id to index. The global `nextIndex` still numbers new songs. A row with no song id is not indexed
- [x] A "More" button (class `fivehearts-more-toggle`, text `More`, `aria-expanded` `false`) follows the category select in the panel. A wrapper `div` with class `fivehearts-more`, created with `style.display = "none"`, holds the New category button, the sort select, the filter select, the export and import buttons, and the hidden file input. A click on the toggle flips the wrapper between `none` and `""` and sets `aria-expanded`
- [x] The five hearts and the category select stay in the panel, outside the wrapper
- [x] `node --test userscript/test/fivehearts.test.js` passes (36 tests), unchanged
- [x] `node --check userscript/fivehearts.user.js` passes
- [x] `node extension/build.js` runs after the last edit, and `node --test extension/test/extension.test.js` passes (4 tests)

## Notes

Current code, which you read first: `ensureControl(bar)` near line 457 builds the panel and calls `appendButtons`, `appendChooser`, `appendViewSelects` and `appendTransfer`. `appendChooser` near line 514 appends its select and its New category button to the control it receives. `appendViewSelects` near line 558 and `appendTransfer` near line 615 append to the control they receive. `addRowControl` near line 690 builds the row control. `applyListView` and `originalIndex` are near lines 747 to 794.

Change these as follows:

- `appendChooser(control, more)`: the select goes to `control`; the New category button goes to `more`.
- `appendViewSelects(more)` and `appendTransfer(more)`: pass the wrapper in place of the control.
- In `ensureControl`, create the wrapper and the toggle, and append in this order to the panel: hearts, category select, toggle, wrapper. Keep the existing `click` stop on the panel.
- `syncChooser` and `syncViewSelects` query `#fivehearts-hearts select.fivehearts-category` and similar. They still find the elements inside the wrapper, so do not change them.
- Index sketch for `applyListView`, to replace the WeakMap keyed by row:

```js
const originalIndex = new WeakMap(); // container -> Map(songId -> index)
...
const parent = row.parentElement;
if (!parent) { continue; }
const songId = songIdOf(row);
let indexes = originalIndex.get(parent);
if (!indexes) { indexes = new Map(); originalIndex.set(parent, indexes); }
if (!indexes.has(songId)) { indexes.set(songId, nextIndex); nextIndex += 1; }
// item.index = indexes.get(songId)
```

Keep the `groups` logic and the reorder loop as they are.

Do not change the pure functions, the tests, or `extension/build.js`. Write in English, with no emoji in code or files. Send the output of each test run to a file under `C:/Users/NAKORN~1/AppData/Local/Temp/claude/s/542595339757/scratchpad/`, and read the totals from that file. Do not run any browser check; the lead does that. Do not change the frontmatter status or the acceptance ticks; the lead ticks them. Commit nothing. In your reply, say what each check showed.

## Result

Lead's checks, on a local page `http://127.0.0.1:8765/test.html` (scratchpad `r25-test.html`). The page mirrors the YouTube Music element names; it is not the real YouTube Music page. Layout was not looked at.

- Event stops: `dblclick`, `pointerdown` and `mousedown` dispatched on a row heart do not reach the row (0 of 3 each); on the row title they do (1 each); on a panel heart they do not reach the player bar (0 each).
- Keys: `keydown` and `keyup` dispatched on the panel's category select do not reach `document` (0); a `keydown` on `body` does (1).
- Storage: after a library write, a `storage` event with the library key shows 4 on the row; after a second write, a `storage` event with key `null` shows 2; after the saved value is restored, the row shows 0.
- Playlist order: a row replaced by a clone of the same song keeps its place (order `a,b,c` before and after). Not run against the code before this change.
- More group: starts hidden with `aria-expanded` `false`; the five hearts and the category select are outside it; sort, filter, New category, export and import are inside it; the toggle shows and hides it.
- Page errors during the checks: 0.

The test origin's localStorage was restored. The owner's YouTube Music account was not used.

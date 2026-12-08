---
id: 20261208-1610-userscript-debts
status: open
created: 2026-12-08T16:10:00+07:00
kind: fix
---

# Close the userscript debts from R19 to R21

## Problem

Four debts were accepted in R19 to R21 and never fixed, and one was left open with the panel's layout. A double-click on a row's heart plays that row. Keys pressed in the bottom panel can reach YouTube Music's own shortcuts. Two tabs overwrite each other's ratings. A row that YouTube re-renders loses its place under "Playlist order". The bottom panel covers the lowest visible rows and the right side of each row. Each one can cost the owner a rating or make the page play a song they did not choose.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | A `dblclick`, `pointerdown` and `mousedown` on a heart of a row, or on a heart of the bottom panel, stop at that control, so they do not reach the row or the player bar | R19 F1: a double-click on a heart reached the row and played it | assistant |
| D2 | `keydown` and `keyup` pressed inside the bottom panel stop at the panel, so YouTube Music's shortcuts do not run while the owner uses a select, a button or a file dialog there | R20 F2: keyboard focus in the panel was never checked, and shortcuts may run | assistant |
| D3 | The page listens for the `storage` event on `window`. When another tab changes the library or the category, or clears the storage (key `null`), this tab reads the library and the category again and redraws | R20 F3: each tab held its own copy, so the last save overwrote the other tab's ratings | assistant |
| D4 | Within one list container, the first position a song takes is kept by its song id: the page keeps a Map from song id to index per container. A row that YouTube replaces with a new element of the same song keeps its place under "Playlist order". Two rows of one song in one container share one index | R21 F1: a replaced element went to the end of the order | assistant |
| D5 | The sort select, the filter select, the New category button, and the export and import buttons go into a "More" group that starts hidden; a "More" button shows and hides it. The category select and the five hearts stay visible in the panel | The group narrows the panel, so it covers less of each row (R20 F2, R21). The hearts rate the chosen category, so the category select stays visible. The group's default is a choice: the owner has not decided it | proposed: the owner has not chosen whether these controls start hidden |

Withdrawn:
- moving the panel to another corner or higher on the page: it needs a layout decision, and the lowest rows stay covered vertically until then;
- the queue button of R22: R22 is set aside, and its code is not on the default branch;
- syncing between devices (R17).

## Acceptance

- [ ] A `dblclick`, `pointerdown` or `mousedown` dispatched on a heart of a row does not reach the row element (browser: a listener on the row counts no such event after a synthetic dispatch on the heart; the playing song is unchanged)
- [ ] A `keydown` dispatched inside the bottom panel does not reach a listener on `document` (browser: the listener counts no key from the panel)
- [ ] A `storage` event with the library key, after a change to the stored library, makes the row show the stored value (browser: the event is dispatched after a write to localStorage, and the row then shows the new value)
- [ ] With "Playlist order", a row whose element is replaced by a new element of the same song goes back to its first position (browser: the order of song ids is the same before and after the replacement)
- [ ] The "More" button shows and hides the group; the group starts hidden; the category select and the five hearts are always shown (browser)
- [ ] `node --test userscript/test/fivehearts.test.js` passes (36 tests)
- [ ] `node --check userscript/fivehearts.user.js` passes
- [ ] `node extension/build.js` runs after the last edit, and `node --test extension/test/extension.test.js` passes (4 tests)

## Out of scope

- Moving the panel to another place on the page
- Merging edits made in two tabs at the same moment; the last save still wins, as before
- Any change to the queue, to playback, or to the stored ratings
- The R22 queue button

## Technical shape

All changes are in the page code of `userscript/fivehearts.user.js`, and `extension/fivehearts.js` is rebuilt from it. The panel gets a "More" button and a wrapper for the group. The hearts, the row controls and the panel stop the listed events. A `storage` listener on `window` reloads the library and the category. `originalIndex` becomes a `WeakMap` from list container to a `Map` from song id to index. No pure function changes, so the node tests stay as they are.

## Risks and unverified facts

- The storage listener is checked with a synthetic `StorageEvent` after a real localStorage write in the same tab. Two real tabs were not run in the browser.
- D5 hides sort and filter by default; the owner's first click shows them. The default is proposed.
- Stopping `keydown` in the panel may block a shortcut the owner expects while a select has focus. None is known.
- Stopping `pointerdown` and `mousedown` does not stop a select from opening, because stopping propagation does not cancel the default action. The browser check covers the More group.
- A song that appears twice in one container shares one index, so the order of its two rows is their order on the page.
- A container that YouTube reuses for another playlist keeps the indices of the songs it still holds. Not checked.

## Provenance

- docs/work/20261208-1518-userscript-list-hearts (R19 F1)
- docs/work/20261208-1532-userscript-categories (R20 F2, F3)
- docs/work/20261208-1534-userscript-sort-filter (R21 F1)
- docs/ROADMAP.md (R25)

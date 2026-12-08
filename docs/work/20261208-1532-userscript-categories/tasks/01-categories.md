---
id: 01
status: done
blocked_by: []
owns: [userscript/fivehearts.user.js, userscript/test/fivehearts.test.js]
---

# Userscript: named heart categories and a chooser in the player bar

## Goal

`userscript/fivehearts.user.js` keeps named heart categories next to `overall`, shows a chooser in the player bar,
and makes every control show and set the hearts of the chosen category.

## Acceptance

- [x] `node --test userscript/test/fivehearts.test.js` passes, with new tests for `addCategory`, `categoryNames`, the category isolation of ratings, and `load` refusing a non-string category entry
- [x] `node --check userscript/fivehearts.user.js` passes
- [x] Each control is still added once per element, and the R19 rules for rows and queue items are unchanged

## Notes

- Shape and rules: spec D1, D2, D6, D7. `overall` is never stored in `categories`.
- Pure functions to export with the others: `addCategory(library, name)` returns `{ library, error }` where `error` is null on success and a short English message otherwise; `categoryNames(library)` returns `["overall", ...names]` with duplicates removed.
- `load` also refuses when `categories` contains anything other than non-empty strings. Keep the existing refusals.
- The chosen category: `state.category`, read from `localStorage` key `fivehearts.category.v1` at start (fall back to `overall` when the value is missing or not in the list), and written when it changes. Replace the constant `CATEGORY` everywhere in the page code with `state.category`.
- The bar control gets a `select` (listing `categoryNames`) and a `button` labelled "New category" placed after the five heart buttons. The button calls `window.prompt`, then `addCategory`; on an error it calls `window.alert` with the message; on success it saves the library with `save` (the same refusal rule as ratings applies) and sets the chosen category to the new name.
- On a change of the chosen category, call `refreshAll` so every control redraws.
- Row controls use `state.category` in place of the constant when they draw and when they set.
- Use no libraries. Run `node --test userscript/test/fivehearts.test.js` once at the end, with its output in `target/r20-test.log`, and read the totals from that file.
- Changes made by the lead after the implementer reported, before the browser run:
  - `draw` selects only `button[data-hearts]`. Before this, the "New category" button matched too and its label was overwritten with a heart.
  - The bar control has a fixed-position style, floating above the player bar at the bottom right. Inside the bar's layout the control sat below the visible area (measured: top at 956 px in a 968 px viewport, bar content ends at 956 px).
- Ran: `node --test` 20 of 20 pass (`target/r20-test-lead.log`). `node --check` passes.
- Ran in Chrome, script pasted by hand on each page load: the chooser lists `overall`; a new category made through the prompt is listed and selected; a duplicate name (different case) gives the in-use alert and leaves the list alone; 3 hearts set in the category leave the `overall` value at 0; switching to `overall` shows 0 and switching back shows 3; the rating is stored only under the category; the playing song did not change. After a page reload, the chooser shows the saved category, and a row rated in it shows 3 hearts with the category attribute set. Screenshot: the floating panel shows the hearts, the chooser and the button, and it overlaps only the bottom row of the queue.
- Not checked: removing and renaming categories (out of scope), album, artist and home pages (R19 D8), a real userscript manager, keyboard use of the select.

---
id: 01
status: open
blocked_by: []
owns: [userscript/fivehearts.user.js, userscript/test/fivehearts.test.js]
---

# Userscript: sort and filter the song rows, with selects in the bar control

## Goal

`userscript/fivehearts.user.js` sorts the song rows of playlist and search pages by the chosen key and filters them by
the hearts of the chosen category, from two selects in the R20 bar control.

## Acceptance

- [ ] `node --test userscript/test/fivehearts.test.js` passes, with new tests for `orderSongs` and `matchesFilter`
- [ ] `node --check userscript/fivehearts.user.js` passes
- [ ] The R18 to R20 rules are unchanged: storage, one control per element, stopPropagation, the category chooser

## Notes

- Pure functions to export: `orderSongs(items, key)` and `matchesFilter(hearts, key)`. Keys: sort `"playlist"`, `"hearts-high"`, `"hearts-low"`, `"title"`, `"artist"`; filter `"all"`, `"unrated"`, `"rated"`, `"three"`, `"five"` (spec D2 and D4). `orderSongs` returns a new array and does not change the argument.
- Title and artist text: title from `.title-column yt-formatted-string` in the row, artist from `.secondary-flex-columns yt-formatted-string` or `.secondary-flex-columns a`; empty string when missing. Compare with `localeCompare(other, undefined, { sensitivity: "base" })`.
- Original index: a WeakMap from row element to its index, set the first time the row is seen in document order. Later rows get the next free index.
- Applying the view: group the song rows (rows with a song id) by their parent element; for each parent, compute the wanted order and move a row only when the row at that place differs; set `style.display` to "" or "none" from the filter. Skip all DOM moves when the order already matches (no loop).
- Call the view from `refreshAll` (so new rows and rating clicks apply it), and when a select changes.
- Selects: a `select.fivehearts-sort` (aria-label "Sort songs") and a `select.fivehearts-filter` (aria-label "Filter songs") added to the bar control after the category chooser. Add them in `appendChooser` or a sibling function, and keep the options fixed.
- Keep the choices in `state.sort` and `state.filter`, defaults `"playlist"` and `"all"`, not stored.
- Use no libraries. Run `node --test userscript/test/fivehearts.test.js` once at the end, with its output in `target/r21-test.log`, and read the totals from that file.

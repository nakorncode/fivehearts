---
id: 01
status: open
blocked_by: []
owns: [userscript]
---

# Userscript: hearts on each row of YouTube Music's lists

## Goal

`userscript/fivehearts.user.js` shows the five-heart control on each song row of a list page, and a click in a row
redraws every control for that song, including the player bar control of R18.

## Acceptance

- [ ] `node --test userscript/test/fivehearts.test.js` passes
- [ ] `node --check userscript/fivehearts.user.js` passes
- [ ] Each control is added once per row element; the observer adds controls to rows that lack one

## Notes

- Row selector: `ytmusic-responsive-list-item-renderer`. Song id: the `v` parameter of the first `a[href*="watch"]` inside the row.
- Export `videoIdFrom` (used by tests) with the other pure functions. Add tests for the row song id with and without a `list` parameter.
- A click in a row must use the row's song id, not the player's. Stop propagation on the row control, as the bar control does.
- After a click, redraw every row control and the bar control so that they show the same song's hearts.
- Keep the storage rules of R18 (`load`, `save`, refusal of unreadable values, the clear rule).
- Use no libraries. Run `node --test userscript/test/fivehearts.test.js` once at the end, output to `target/r19-test.log`, and read the totals from it.

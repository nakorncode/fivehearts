---
id: 20261211-1000-float-menu
status: active
created: 2026-12-11T10:00+07:00
kind: feature
---

# A floating logo button with the category menu

## Problem

Categories and backup hide in a plain panel, and a category cannot be renamed.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | A floating group at the bottom right: the playing song's five hearts and a round placeholder logo button. | The owner asked for a float button; the player's hearts stay. | assistant |
| D2 | The button opens a small menu: categories with the active one marked, rename and delete beside each, Create, then export, import and sync. | The owner's description. | docs/ROADMAP.md |
| D3 | `overall` is always first and cannot be renamed or deleted. | It is the default. | docs/VISION.md |
| D4 | Names are typed in the browser's prompt, and delete asks first, saying how many songs lose hearts. Delete removes those hearts. | Simple, and the earlier delete behaved so. | assistant |
| D5 | Renaming keeps the category's hearts and its place in the list. | A rename must not lose ratings. | assistant |
| D6 | The group is attached to the page body, not the player bar. | The bar is hidden until a song plays. | assistant |

Withdrawn: a settings page; Shadow DOM.

## Acceptance

- [ ] Choosing a category changes the hearts shown everywhere. Test.
- [ ] Renaming moves the hearts and the active choice; a taken or empty name is refused. Test.
- [ ] Delete asks first and removes only that category's hearts. Test.
- [ ] The menu opens from the button and closes on Escape or a click outside. Test.
- [ ] `check` and `e2e` pass, with a screenshot of the open menu.

## Out of scope

- Browsing (R40); a designed logo.

## Technical shape

A menu module draws the group and calls back into the page script; the library gets a rename function.

## Registration points

- Extension README layout: task 01.

## Risks and unverified facts

- Not seen on the live site.

## Provenance

- docs/VISION.md

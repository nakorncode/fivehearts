---
id: 20261214-0634-ui-polish
status: active
created: 2026-12-14T06:34+07:00
kind: feature
---

# Polish the song table, the floating group and the player-bar hearts

## Problem

Several controls still look like browser defaults: the hearts on the page rows, the song table's buttons and selects, and the menu's controls. The floating group shows five hearts beside its logo that repeat the player's hearts, and it sits at a fixed 84 px above the bottom whether or not the player bar shows. The song table cannot show when a song was first loved or when its hearts last changed, and it cannot hide a column. Every category shows the same heart, so one button means different things in different categories.

Clicking the level a song already has clears its hearts at once, with no way back.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The design direction is in the Design section: the heart is the only ornament, a warm graphite surface, one rose accent used only for active hearts, the system UI font, flat surfaces. | The owner asked for a more beautiful UI and said several controls still look native. A card and pill kit would read as generic. | the user's words, 2026-12-14; plan review in the Design section |
| D2 | "Date loved" and "Last changed" are the song's dates in the category the table filters on; with All, they are Overall's, as the table's loved dates already are (`songtable.ts`). Both show date and time in the browser's locale. Each sorts like the other columns, and a song with no date sorts last in both directions. | Loved dates exist already (R39); the owner asked for both. | the user's words, 2026-12-14; docs/ROADMAP.md R39 |
| D3 | `changed` is an optional library part beside `loved`, per song and category, in seconds since 1970. It is set on each change of level, removed when the hearts are cleared, and carried by export, import, sync and rename as `loved` is. Older ratings have none and show no date. | The same shape keeps old files valid and keeps one merge rule. | assistant |
| D4 | The table's Columns menu shows or hides every column except Song. All columns show by default. The choice is kept on this device under its own key and is not exported or synced. | It is a view choice, and the sync quota is small (docs/ROADMAP.md R42). | assistant |
| D5 | Six icon presets, each with an outline and a solid form: heart, bolt, bookmark, moon, note, leaf. Heart is the default and the only icon of `overall`. A category's icon is kept on this device under its own key, by category name; a rename moves it and a delete drops it. | A view choice, so no new field in the synced file. Another device shows the heart until its icon is set there. | assistant |
| D6 | While a song plays, five heart buttons sit in the player bar beside YouTube Music's like and dislike buttons. They show the playing song's hearts in the active category, filled up to the level and outlined above it, as the table fills them today. They leave the floating group. | The owner asked for them beside the like and dislike buttons. | the user's words, 2026-12-14 |
| D7 | The floating group loses its five hearts. Its round button shows the active category's solid icon in place of "♥5", and the category name stays beside it. The group's bottom edge is 16 px above the window's bottom, or 16 px above the player bar when the bar shows, measured from the bar's height. | The owner asked for the placement; the icon replaces the count, which the hearts now show. | the user's words, 2026-12-14; the icon in place of the count is assistant |
| D8 | Clicking the level a song already has clears its hearts in that category, after `window.confirm` names the song and the category. Cancel keeps the rating. This applies to list rows, queue rows, the song table and the player bar. | The owner asked for a simple browser confirm every time. | the user's words, 2026-12-14 |
| D9 | Every button, select and checkbox in the extension uses the extension's own CSS: no browser border, background or default appearance, and a visible focus ring. | The owner saw native-looking buttons in several places. | the user's words, 2026-12-14 |

Withdrawn: a rose pill group with a shadow and a heart count; an in-page dialog in place of the browser confirm; syncing icons or the column choice.

## Acceptance

- [ ] The song table shows "Date loved" and "Last changed" with date and time, and each sorts in both directions with undated songs last. Test: `songtable.test.ts`, `table-dialog.test.ts`.
- [ ] Clicking a song's current level asks first. Cancel keeps the hearts and both dates; confirm clears them. Test: `page.test.ts`, `table-dialog.test.ts`.
- [ ] A Columns menu hides and shows each column except Song. The choice survives a reload and is absent from the exported file. Test: `table-columns.test.ts`, `table-dialog.test.ts`, `library.test.ts`.
- [ ] Changing a category's icon changes its chip, its menu row and its heart buttons. A rename keeps the icon and a delete drops it. Test: `icons.test.ts`, `menu-panel.test.ts`, `page.test.ts`.
- [ ] The floating group has no hearts. Its bottom offset is 16 px without the player bar and the bar's height plus 16 px with it. Test: `menu.test.ts`, `page.test.ts`.
- [ ] While a song plays, five heart buttons sit in the player bar beside the like and dislike buttons and set the song's hearts. Test: `hearts-control.test.ts`, `extension.test.ts`.
- [ ] No button, select or checkbox keeps browser default styling. Test: `style.test.ts`.
- [ ] `npm --prefix extension run check` passes. `npm --prefix extension run e2e` passes, and its screenshots in `extension/e2e/screenshots` are looked at.

## Out of scope

- Album art and the full table mode (R53, set aside).
- Syncing icons or the column choice.
- Changing YouTube Music's own like and dislike buttons.
- Publishing to the Chrome Web Store (R33).

## Design

The subject is one listener's own ratings, kept beside YouTube Music. The page is dark. The extension sits in it without copying YouTube's red.

Palette, as named values: ink `#171512` for panels; raised `#221F1A` for popovers and the table header; line `#3B352D` for dividers only where a table needs them; text `#F2ECE4`; muted `#9D948A`; heart `#E4577A`, used only for active hearts and the active category icon.

Type: one family, the system UI face, led by "Segoe UI Variable Text", then "Segoe UI", Roboto and system-ui. Sizes 12, 14 and 16 px; weights 400 and 600; sentence case; tabular numerals for counts and dates; no capitals, no letter spacing, no monospace.

Layout: flat surfaces; 8 px radius on controls and 12 px on popovers; a 4 px spacing grid (4, 8, 12, 16). Text aligns left; counts and dates align right in their columns. The popover shadow is the only shadow. Each bar has one solid primary button; the others are outlined in muted text.

Icons: a 24-unit viewBox, outline stroke 1.8 with round joins, and a solid form that fills the body shapes with the same stroke. The category icon is the one memorable shape, the same six shapes wherever a category appears.

Principles: no cards, gradients, all-caps labels, arrows in button text, middle dots in meta text, or template eyebrows. Motion is a 120 ms colour change on buttons only, and none under reduced motion.

Plan review: the first pass used a rose pill group with a shadow and a heart count. That is the generic floating pill, so the group keeps only the round icon button and the category name. The first pass also used card rows in the table; the table stays a flat list with rules.

## Registration points

- `extension/README.md`, layout list: task 08.
- GLOSSARY.md: not touched. The new labels are UI copy, not domain terms.
- The skill table, the install lines, the managed block, the copies and the lock file: not touched.

## Risks and unverified facts

- The player bar's like and dislike markup (`ytmusic-like-button-renderer` and `ytmusic-dislike-button-renderer` inside `ytmusic-player-bar`) is not checked on the live site. The e2e fixture has an empty player bar. The owner checks by hand, as AGENTS.md asks.
- The offset is measured from the bar's height; the fixture proves only the arithmetic.
- `window.confirm` may be silenced by the browser; not verified.
- `changed` adds bytes to the synced file; the size is not measured.
- docs/ROADMAP.md says R54 waits for R53, since both change the song table. The owner asked for this work now. R53 stays set aside, and this work keeps to columns, icons and colours.
- none

## Provenance

- the user's request, 2026-12-14
- docs/ROADMAP.md (R39, R42, R53, R54)
- docs/work/20261211-1030-loved-date
- docs/decisions/20261211-1734-stack.md

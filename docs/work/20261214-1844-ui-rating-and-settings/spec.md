---
id: 20261214-1844-ui-rating-and-settings
status: active
created: 2026-12-14T18:44+07:00
kind: feature
---

# Smaller rating controls, more icons, and settings for hearts and columns

## Problem

The five rating buttons are too wide. On the home page, every row of songs carries five more buttons, which crowds the list. The buttons on the player bar are too small to read. The solid music note fills only its two heads, so its stems look thin beside the other icons. Clicking a song's title in the song table opens a watch page, and the table covers the whole screen, player bar included. Columns can be hidden but not reordered. Clearing a song's hearts always asks first, and the owner cannot switch that off.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Every five-icon rating control shares one compact style: buttons 22 px, icons 16 px, no gap, no frame, muted outline and rose solid. The player bar's control is larger: buttons 28 px, icons 20 px, still no gap. | The owner asked for a narrow control like a five-star review, and for larger icons on the player bar. | the user's words, 2026-12-14 |
| D2 | The row controls are not added on the home page, whose path is `/`. Other pages keep them. | The owner said the home list has many songs and the buttons can go there. Read as the home page only. | proposed by assistant; the owner may have meant every page |
| D3 | The icon presets grow to fifteen: heart, star, sparkle, bolt, flame, crown, diamond, bookmark, moon, note, leaf, vinyl, headphones, mic, face. Each draws an outline form and a solid form. | The owner asked for more icons, such as stars and an anime face, that suit music genres. | the user's words, 2026-12-14; the set chosen by assistant |
| D4 | The solid note fills its two stems and its beam as well as its heads. | The owner saw the solid note fill only the heads. | the user's words, 2026-12-14 |
| D5 | Clicking a song's title in the song table plays that song. The watch-page link goes; the artist and album keep their search links. | The owner asked for a title click that plays. | assistant |
| D6 | The title click plays only that song, not the rest of the table. | The smallest meaning of "click to play". The Play buttons already queue lists. | proposed by assistant |
| D7 | The song table stops at the top of the player bar. page.ts measures the bar and sets the CSS variable `--fh-bar` on the document root; the table's overlay leaves that space free. | The owner asked for the player bar to stay visible and usable. | the user's words, 2026-12-14 |
| D8 | Column order is a device setting under its own key. The first column, Song, stays first and cannot be hidden or moved. A column in the Columns menu moves by a grip handle, with a pointer drag or with the arrow keys. | The owner asked for drag ordering with a grip icon. Song is the play column, so it stays fixed. | the user's words, 2026-12-14; the pinned Song by assistant |
| D9 | A device setting, "Ask before clearing a song's hearts", is a checkbox in Settings. It is on by default. When it is off, a click on a song's current heart level clears it at once. | The owner asked to set this per device. | the user's words, 2026-12-14 |
| D10 | Column order and the setting are device-only: they are not in the exported file, "Reset everything" deletes them, and the setting returns to on. | They match the icons and the column choice, which are device-only too. | assistant |

Withdrawn: removing the row controls on every page, since the owner named the home page; a larger group of rating buttons in the song table.

## Acceptance

- [ ] The five-icon controls in the song table, the song rows and the player bar sit side by side with no gap. The table and row buttons are 22 px wide, and the player bar's are 28 px. Test: `hearts-control.test.ts`, `table-rows.test.ts`, `table-dialog.test.ts`.
- [ ] The home page (path `/`) adds no row controls, and a playlist page does. Test: `page.test.ts`.
- [ ] The icon picker offers fifteen presets, and each one draws an outline form and a solid form. Test: `icons.test.ts`, `menu-panel.test.ts`.
- [ ] The solid note fills its heads, its stems and its beam. Test: `icons.test.ts`.
- [ ] Clicking a song's title in the song table plays that song. Test: `table-rows.test.ts`, `table-dialog.test.ts`.
- [ ] The song table's overlay stops at the top of the player bar: its bottom inset is `var(--fh-bar, 0px)`, and page.ts sets `--fh-bar` to the bar's height. Test: `table-dialog.test.ts`, `page.test.ts`.
- [ ] The Columns menu lists the hideable columns, each with a grip handle. ArrowUp and ArrowDown move a column, the new order is saved under the column-order key, and the table draws in that order. Song stays first. Test: `table-columns.test.ts`, `table-dialog.test.ts`.
- [ ] Settings has the checkbox "Ask before clearing a song's hearts", on by default. When it is off, a click on a song's current heart level clears it with no confirm. Test: `settings.test.ts`, `page.test.ts`.
- [ ] "Reset everything" deletes the column-order and settings keys, and the setting returns to on. Test: `reset.test.ts`, `page.test.ts`.
- [ ] `npm --prefix extension run check` passes, and `npm --prefix extension run e2e` passes, with the screenshots in `extension/e2e/screenshots` looked at.

## Out of scope

- Syncing settings, icons or column order between devices.
- Showing category icons in the table headers.
- Checking the live YouTube Music home page or the live player bar; the owner does that by hand.
- Any change to how hearts are counted or stored in the library file.

## Technical shape

- `icons.ts`: each preset holds an outline shape list and a solid shape list. Outline shapes are stroked; solid shapes are filled, with an even-odd rule where a shape has holes.
- `hearts-control.ts`: the rating class and one shared style string for the rating group, the larger player bar sizes, and the title play button.
- `table-rows.ts`: the heart cells sit in a rating group; the title is a play button when a play handler is given.
- `table-columns.ts`: the column order model, with pure functions for ordering and moving and tolerant load and save under the column-order key.
- `table-dialog.ts`: the Columns menu with grip handles and arrow keys; the overlay's bottom inset; the title play handler.
- `settings.ts`: the device settings under the settings key, with defaults on and pure updates.
- `reset.ts`: the device key list gains the column-order and settings keys.
- `page.ts` and the menu: the settings checkbox, the `--fh-bar` variable, the home page rule, the confirm rule read from the setting, and the settings reload after a reset.

## Registration points

- `extension/README.md`: owned by task 09 (module list, the icon count, settings and column order).
- `GLOSSARY.md`: not touched; the change adds no domain term.
- The README skill table, the loom-init install lines, the managed block of AGENTS.md and its template, the copies and lock file, and the tests that name skills: not touched; this change adds no skill.

## Risks and unverified facts

- The home page is detected by the path `/`. Whether YouTube Music's home page uses that path is not checked live; the owner checks it by hand.
- The new icons, the face above all, may look weak at 16 px. The screenshots decide; the lead looks at them at close.
- Row controls already on the page must be removed when the home rule applies, not only skipped for new rows (task 08).
- The bar height is measured on each refresh and on window resize. When the bar is absent the overlay uses 0 px.

## Provenance

- the user's words, 2026-12-14, in this conversation
- the code map made for this work item: the row controls in `page.ts`, the player bar in `hearts-control.ts`, the table in `table-dialog.ts` and `table-rows.ts`, the presets in `icons.ts`, and the settings view in `menu-panel.ts`
- the closed work item `20261214-0713-column-keys-and-reset`, for the device key pattern

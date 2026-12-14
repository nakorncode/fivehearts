---
id: 20261214-0713-column-keys-and-reset
status: active
created: 2026-12-14T07:13+07:00
kind: fix
---

# Keep category columns apart from song columns, and delete the device settings on reset

## Problem

Two findings from the review of 20261214-0634-ui-polish. First, a category named like a song column (loved, changed, plays, title, artist, album or lastPlayed) shares its sort and cell key with that column, so its column shows the wrong content and sorts by the wrong value. Second, "delete everything" in the menu leaves the category icons and the column choice on the device, so an old icon comes back when a category of the same name is created again.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | A category column's sort and cell key is `category:<name>`, the same as its column id in `columnsFor`. Song columns keep their words: title, artist, album, plays, lastPlayed, loved, changed. The table strips the prefix to read hearts and to call the host. | The root cause is one key namespace for both kinds of column. A prefix removes the clash for any name, with no naming rule and no change to existing data. | assistant; the user's words, 2026-12-14: "find the best solution yourself" |
| D2 | No stored data changes for D1. Sort keys are not saved. | Nothing to migrate; existing libraries open as before. | assistant |
| D3 | `DEVICE_KEYS` gains the icon key and the column key, so "delete everything" removes all six device keys. | The reset promises to delete this device's settings, and these two are device settings. | the user's words, 2026-12-14: "fix F3 now" |
| D4 | The reset text names the icons and the column choice, and the page's icon map is emptied at the same time as the storage. | The owner must read what is deleted, and the screen must not keep an icon that is gone from storage. | assistant |

Withdrawn: a naming rule that refuses song-column names for categories; it would refuse names people already use and needs a migration.

## Acceptance

- [ ] `categoryColumnKey("loved")` is `category:loved`, and `categoryNameOf` gives `loved` back; `categoryNameOf("loved")` is `null`. Test: `table-columns.test.ts`.
- [ ] A category named loved, changed, plays, title, artist, album or lastPlayed shows its own hearts, sorts by them, and calls `rate` with its name. Test: `songtable.test.ts`, `table-rows.test.ts`, `table-dialog.test.ts`.
- [ ] The song columns still sort and show as before. Test: the existing `songtable.test.ts` and `table-state.test.ts` pass after their key updates.
- [ ] `DEVICE_KEYS` is the library, category, details, plays, icon and column keys in that order, and `clearDevice` removes all six. Test: `reset.test.ts`.
- [ ] The reset text names the icons and the column choice. Test: `page.test.ts`.
- [ ] After a reset the page draws the default heart for every category and shows every column, with no reload. Test: `page.test.ts`.
- [ ] `npm --prefix extension run check` passes, and `npm --prefix extension run e2e` passes.

## Out of scope

- A naming rule for categories.
- Migrating stored data.
- The player-bar label without a song name (review finding F4).

## Technical shape

`table-columns.ts` gains `categoryColumnKey` and `categoryNameOf`, and `columnsFor` uses them. `songtable.ts` and the table's row and dialog code read the category name from the key. `reset.ts` imports the two device keys from `icons.ts` and `table-columns.ts`. `page.ts` empties its icon map in the reset.

## Registration points

- `extension/README.md`: task 02, only if it lists what the reset deletes.
- GLOSSARY.md: not touched; no new domain term.
- The skill table, the install lines, the managed block, the copies and the lock file: not touched.

## Risks and unverified facts

- The table's columns are read from `columnsFor` on each draw, so a key change reaches every draw; not checked on the live site.
- `reset.ts` importing `icons.ts` brings Preact into the reset module; the build will show whether it changes the bundle size. Not measured.
- none

## Provenance

- the review of 20261214-0634-ui-polish (F2 and F3, docs/work/20261214-0634-ui-polish, review file removed at close)
- the user's words, 2026-12-14

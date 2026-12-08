---
id: 20261208-1532-userscript-categories
status: done
created: 2026-12-08T15:32:00+07:00
kind: feature
---

# Heart categories: overall plus named ones, one song rated in several

## Problem

The userscript rates a song in one category only, `overall`. The owner wants a song rated in more than one
category, for example "Calm" or "Workout", each with its own 1-5 hearts, and wants to choose which category the
hearts on the page show and set.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The stored `categories` list holds the named categories as strings, in order; `overall` is always first and is never stored in the list | Same shape as the native library | src/store.rs, `category_names` and `categories` (R9) |
| D2 | A new name is trimmed, has 1 to 30 characters, is not `overall`, and is not already in use, compared without case | Same rule as the native library | src/store.rs, `add_category` (R9) |
| D3 | The category chooser is a select element in the player bar control, next to the hearts, with a "New category" button that asks for the name with `window.prompt` | One place, no new panel. The bar is the only control that already belongs to the page's player | proposed: the bar placement is the least intrusive of the options considered; a tab strip above the list would need more page structure |
| D4 | The chosen category is kept in localStorage under `fivehearts.category.v1` as its name; when that name is no longer in the list, `overall` is used | The choice survives a reload | assistant |
| D5 | Every control, the bar and every row, shows and sets the hearts of the chosen category; the song's hearts in other categories are left alone | One song, several categories | R9 and the R20 item |
| D6 | Adding a category never changes existing ratings | Same as the native library | src/store.rs, `add_category` (R9) |
| D7 | `load` refuses a stored `categories` list that holds anything other than non-empty strings, so a later save cannot overwrite it | Same rule as the wrong-shape refusal of R18 | assistant |
| D8 | Removing or renaming a category is not part of this item | The R20 item lists adding and choosing only | docs/ROADMAP.md |

Withdrawn: a separate panel for categories, because it would need more page structure than the bar control.

## Acceptance

- [x] `node --test userscript/test/fivehearts.test.js` passes, covering `addCategory` (trims, rejects empty, 31 characters, `overall`, a name in use without regard to case, accepts a new name and appends it), `categoryNames` (overall first, no duplicates), that a rating in one category leaves another unchanged, and `load` refusing a list with a non-string entry
- [x] `node --check userscript/fivehearts.user.js` passes
- [x] In the browser, on a watch page with the queue open: a new category made through the prompt appears in the chooser; 3 hearts set in it leave the `overall` value unchanged; switching back to `overall` shows its own value
- [x] After a page reload, the category list and the chosen category are kept, and the rows on the playlist show the chosen category's hearts
- [x] `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` still pass (the Rust code is unchanged)

## Out of scope

- Removing and renaming categories (D8)
- Sorting and filtering by category (R21)
- Export and import of categories (R15)

## Technical shape

The same file gets two pure functions for tests: one returns a new library with a category added, or an error
message; the other lists the category names in order. The page code keeps the chosen category in state instead of
the constant `CATEGORY`, and redraws every control when it changes. Storage keeps its R18 rules.

## Risks and unverified facts

- The chooser inside the bar control may change the bar's layout. A screenshot check on the playlist and the bar settles it.
- `window.prompt` may be blocked on some pages. The check uses an override of `window.prompt` in the test browser tab.

## Provenance

- docs/work/20261208-1518-userscript-list-hearts (R19: the row controls and the rules they share)
- src/store.rs (R9: category shape and rules)
- docs/ROADMAP.md (R20)

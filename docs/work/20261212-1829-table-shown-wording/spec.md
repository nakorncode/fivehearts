---
id: 20261212-1829-table-shown-wording
status: active
created: 2026-12-12T18:29:00+07:00
kind: change
---

# Song table: say "shown" instead of "on this page"

## Problem

The song table has no pages. It grows by scrolling, and its select-all box selects the rows drawn so far. The label
"Select all on this page" and the property `allOnPage` still speak of pages, which the table no longer has. Roadmap row
R55, and review finding F1 of 20261212-1729-table-playback-close-scroll.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The select-all label reads "Select all shown songs", and the property `allOnPage` is renamed `allShown`. | The box acts on the rows drawn so far, so the name says that. | assistant, from roadmap row R55 |
| D2 | The behaviour does not change: select-all still selects only the shown rows, not every matching row. | The owner asked for a wording change. Selecting every matching row is a behaviour change the owner has not asked for. | noted: the owner may want every matching row later; not changed here |
| D3 | The unit test titles that name the page change with the wording. The end-to-end suite does not name the label, so it does not change. | Keeps the test names true. | assistant |

## Acceptance

- [ ] The select-all box's accessible name is "Select all shown songs". Checked by the unit test of the table rows.
- [ ] The property is `allShown` in the table rows and the table dialog, and its comment says "shown". Checked by a search and by the unit tests.
- [ ] A search of `extension/` (excluding node_modules) finds no "on this page" and no "allOnPage". Checked by the search.
- [ ] The behaviour is unchanged: the select-all box still selects the shown rows. Checked by the existing unit tests of the table dialog, which pass without a change to their expected behaviour.
- [ ] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [ ] `npm --prefix extension run e2e` passes.

## Out of scope

- Selecting every matching row with the select-all box (D2).
- Any other wording in the page, the menu or the settings.

## Technical shape

Three files: the table rows (the label, the property and its comment), the table dialog (the property's name at the one
place it is passed), and the unit test that names the label and the property.

## Tasks

- 01 (rename): the label, the property and its comment, and the unit test titles that name them.

## Registration points

- None.

## Risks and unverified facts

- None known. The rename does not touch any stored data.

## Provenance

- The roadmap row R55, from the review finding F1 of 20261212-1729-table-playback-close-scroll.

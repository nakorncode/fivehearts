---
id: 20261212-1805-table-all-category
status: active
created: 2026-12-12T18:05:00+07:00
kind: feature
---

# Song table: All as the default category

## Problem

The song table opens on Overall only, and it cannot show songs rated in any category at once. The owner wants All as the
default, so the table starts with every rated song. Roadmap row R49.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The category select lists All first, and the table opens on All from the menu. | The owner asked for All as the default. | the owner's words, 2026-12-12 |
| D2 | In the filter, All is `null`; a category keeps its stored name. | A user can name a category "All", so a text value would collide with it. | assistant |
| D3 | With All, a song counts when at least one category holds hearts within the lowest and highest range. | The range is per category, so All is the union of the categories. | assistant, proposed: the owner has not confirmed this reading |
| D4 | With All, the loved dates and the play order of the table use the Overall category. | One song has a loved date per category, so All has no single date. | assistant, proposed |
| D5 | The category columns keep showing their filled hearts, as they do now. | The owner's words "shows the heart count completely" can mean the count already shown. | assistant, proposed: the owner should confirm this part |

## Acceptance

- [ ] The category select lists All first, and it is selected when the table opens from the menu. Checked by a unit test of the select and an end-to-end test.
- [ ] A song appears under All when any category holds hearts within the range, and not when none does. Checked by a unit test of the rows.
- [ ] A category column still sorts and filters by its own category. Checked by the existing tests, unchanged.
- [ ] With All, the loved dates come from Overall. Checked by a unit test of the rows.
- [ ] A category named All cannot clash with the filter. Checked by the types and a unit test that a category named "All" still filters by its own name.
- [ ] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [ ] `npm --prefix extension run e2e` passes, the Show songs test expects All, and the table screenshot is looked at.

## Out of scope

- Changing how the category columns draw their hearts. D5 keeps them as they are until the owner confirms.
- Any change to the play buttons, the footer, the links or the batch scroll.

## Technical shape

The filter type takes `category: string | null`. `null` means All. The library's row selection and the table's row
builder accept `null`: with `null`, a song is kept when any category's hearts fall in the range. The table bar's select
gets an All option with the value `""`, which maps to `null`. The menu's Show songs opener passes `null` and the
loved-date category Overall.

## Tasks

- 01 (library, rows and table bar): the filter type, the row rules for `null`, the select option, and their unit tests.
- 02 (page wiring and end-to-end): the menu opener, the play category, and the end-to-end tests. Blocked by 01.

## Registration points

- None. No skill, no release, no roadmap change beyond this row's Work and Status.

## Risks and unverified facts

- D3 and D4 are proposed readings. The owner can change them in review; the change is small.
- D5 is a proposed reading of the owner's words. If the owner meant something else, that is a later item.

## Provenance

- The owner's words in chat, 2026-12-12: All as the default category, and the category columns show the heart count.
- The roadmap row R49.

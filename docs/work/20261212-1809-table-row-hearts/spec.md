---
id: 20261212-1809-table-row-hearts
status: active
created: 2026-12-12T18:09:00+07:00
kind: feature
---

# Song table: set a song's hearts on its row

## Problem

The song table shows each song's hearts as text, so the owner must leave the table to change them. The owner wants to
set the hearts on the row itself. Roadmap row R50.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Each category column shows five heart buttons. A click on button n sets that category's hearts to n. A click on the current count sets it to 0. | The owner asked to set the hearts on each row. The click rule is the one the page's buttons use. | the owner's words, 2026-12-12; the layout, assistant |
| D2 | A rating does not remove the row from the table. The row stays until the filter changes or the table is opened again, even if the rating takes the song out of the filter. | A row that vanished under the pointer would be confusing. | assistant, proposed |
| D3 | A rating in the table uses the same save rule and loved-date rule as the page's buttons. It does not change the menu's active category. | The owner's ratings must match in every place. | assistant |
| D4 | The hearts show as five buttons: filled hearts for the count and outlined hearts for the rest. A zero shows five outlined hearts. | Five outlined hearts are the only visible targets. | assistant, proposed: this changes the look that R49 kept, so the owner must confirm it |
| D5 | Each button is labelled "Rate n of 5 hearts: <title>, <category label>". | The label names the song and the category, so the buttons are told apart. | assistant |

## Acceptance

- [ ] Each category cell holds five heart buttons, filled for the count and outlined for the rest. Checked by a unit test of the rows.
- [ ] A click on button n sets that category's hearts to n, and a click on the current count sets them to 0. Checked by a unit test of the rows and the dialog.
- [ ] A rating keeps its row in the table, with its hearts updated in place. Checked by a unit test of the dialog.
- [ ] A rating in the table saves the same way as a page button, and does not change the active category. Checked by the end-to-end test.
- [ ] The button labels follow D5. Checked by a unit test.
- [ ] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [ ] `npm --prefix extension run e2e` passes, one end-to-end test sets a row's hearts and sees them change, and the table screenshot is looked at.

## Out of scope

- The title, artist and album cells, and the sort and filter behaviour, which the earlier items cover.
- Changing the page's own buttons.

## Technical shape

`table-rows.ts` renders the five buttons for each category cell and calls a rate callback. `table-dialog.ts` passes the
callback to the host and, after a rating, updates that row's hearts in the table state without filtering again. `page.ts`
gives the table a rate function that uses the page's save and loved-date rule with the category it is given.

## Tasks

- 01 (rows and dialog): the five buttons, the click rule, the labels, and the in-place update, with their unit tests.
- 02 (page wiring and end-to-end): the page's rate function for a category, and the end-to-end test. Blocked by 01.

## Registration points

- None.

## Risks and unverified facts

- D4 conflicts with R49's decision to keep filled text in the category columns. The owner must choose between the two
  looks; this item follows the newer request, and the report says so.
- D2 keeps a row that no longer matches the filter. The owner can change this; it is a small change.

## Provenance

- The owner's words in chat, 2026-12-12: set the hearts of each row directly on the table.
- The roadmap row R50.

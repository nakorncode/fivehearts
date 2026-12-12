---
id: 20261212-1825-table-header-names
status: active
created: 2026-12-12T18:25:00+07:00
kind: change
---

# Song table: rename the two play headers

## Problem

The song table's two play columns are headed "Plays here" and "Last played here". The owner wants the headers to read
"Total played" and "Last played". The data stays on this device, as before. Roadmap row R52.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The headers read "Total played" for the count and "Last played" for the last play date. | The owner asked for these names, in the roadmap row. | the owner's words, 2026-12-12 |
| D2 | Only the header text changes. The sort keys, the cell values and the storage keys stay the same. | The change is a rename; the data and its behaviour are not part of it. | assistant |
| D3 | Reports and specs of closed work items keep the old names. | They are history of what was built then. | assistant |

## Acceptance

- [ ] The song table headers read "Total played" and "Last played". Checked by the unit tests of the table dialog and the table rows.
- [ ] No source, test or end-to-end file still uses "Plays here" or "Last played here". Checked by a search of the extension folder.
- [ ] Each test file touched passes when run alone, with its totals read from the output file.
- [ ] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [ ] `npm --prefix extension run e2e` passes, and the table screenshot is looked at.

## Out of scope

- A note on the header that the data is device-only.
- Closed work items' reports and specs.

## Technical shape

The label pairs of the song columns change in `table-dialog.ts`. The unit and end-to-end tests that name the headers
change with them.

## Tasks

- 01 (rename): the header labels, and every test that names them.

## Registration points

- None.

## Risks and unverified facts

- None known. The table has no other place that names the headers.

## Provenance

- The owner's words in chat, 2026-12-12: add total played and last played columns.
- The roadmap row R52.

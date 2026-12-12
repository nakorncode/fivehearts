---
id: 20261212-1814-table-sort-arrows
status: active
created: 2026-12-12T18:14:00+07:00
kind: feature
---

# Song table: sort arrows on the sorted column

## Problem

The song table sorts by a column when its header is clicked, but nothing shows which column is sorted or in which
direction. The owner asked for an icon that shows both. Roadmap row R51.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | The sorted column shows an up triangle when ascending, and a down triangle when descending. | The owner asked for an icon showing the sort and its direction. | the owner's words, 2026-12-12 |
| D2 | The triangle is drawn by a style rule on the header button's `::after`, selected by the header's `aria-sort`, with empty content. The header text and its accessible name stay the same. | Chrome counts generated text in a button's accessible name. A text arrow (▲, ▼) changed the name to "Song ▲" and broke the column lookups, so the triangle uses borders instead. Screen readers still hear the sort from `aria-sort`. | assistant, from the first attempt's failing run |
| D3 | Unsorted columns show no triangle. | One triangle shows the sort; one on every column would be noise. | assistant |

## Acceptance

- [ ] The sorted header shows an up triangle when `aria-sort` is ascending and a down triangle when it is descending. Checked by an end-to-end test that reads the border widths of the header button's `::after`.
- [ ] The other headers show no triangle. Checked by the same end-to-end test.
- [ ] The header text and the accessible names are unchanged, so the existing tests pass without a change to their expected text. Checked by the end-to-end suite.
- [ ] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [ ] `npm --prefix extension run e2e` passes, and the table screenshot is looked at.

## Out of scope

- Any change to the sort rules or to what a header click does.

## Technical shape

The table dialog's style string gets a shared rule on `th[aria-sort="ascending"] button::after` and
`th[aria-sort="descending"] button::after`, with empty content, an inline block and transparent side borders. Each
direction adds one colored border: ascending takes a bottom border, which points up, and descending takes a top border,
which points down. No text is added to the DOM or the accessible name.

## Tasks

- 01 (style and end-to-end): the triangle rules in the dialog's style string, and the end-to-end test that reads them.

## Registration points

- None.

## Risks and unverified facts

- The first attempt used the text glyphs ▲ and ▼ in `content`. The e2e suite then failed on 14 tests, because Chrome puts
  generated text into the accessible name. The border triangle replaces it (D2). The table screenshot shows whether the
  triangle renders at the header's size.

## Provenance

- The owner's words in chat, 2026-12-12: the sort must show an icon for what is sorted and in which direction.
- The roadmap row R51.

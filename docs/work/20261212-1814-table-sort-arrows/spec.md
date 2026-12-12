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
| D1 | The sorted column shows an up arrow, ▲, when ascending, and a down arrow, ▼, when descending. | The owner asked for an icon showing the sort and its direction. | the owner's words, 2026-12-12 |
| D2 | The arrow is drawn by a style rule that reads the header's `aria-sort`. The header text and its accessible name stay the same. | The existing tests and the accessible names do not change, and screen readers still hear the sort from `aria-sort`. | assistant |
| D3 | Unsorted columns show no arrow. | One arrow shows the sort; an arrow on every column would be noise. | assistant |

## Acceptance

- [ ] The sorted header shows ▲ when `aria-sort` is ascending and ▼ when it is descending. Checked by an end-to-end test that reads the computed style of the header's button after the arrow rule applies.
- [ ] The other headers show no arrow. Checked by the same end-to-end test.
- [ ] The header text and the accessible names are unchanged, so the existing tests pass without a change to their expected text.
- [ ] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [ ] `npm --prefix extension run e2e` passes, and the table screenshot is looked at.

## Out of scope

- Any change to the sort rules or to what a header click does.

## Technical shape

The table dialog's style string gets two rules: one that adds ▲ after the button of a header whose `aria-sort` is
ascending, and one that adds ▼ for descending. Both use the `::after` pseudo-element, so no text changes in the DOM.

## Tasks

- 01 (style and end-to-end): the two arrow rules in the dialog's style string, and the end-to-end test that reads them.

## Registration points

- None.

## Risks and unverified facts

- The glyphs ▲ and ▼ may not exist in the table's font; the browser falls back to another font. The screenshot shows
  whether they render.

## Provenance

- The owner's words in chat, 2026-12-12: the sort must show an icon for what is sorted and in which direction.
- The roadmap row R51.

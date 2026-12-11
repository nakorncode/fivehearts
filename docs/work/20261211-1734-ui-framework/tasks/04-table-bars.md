---
id: 04
status: open
blocked_by: [02]
owns: [extension/src/table-bars.ts, extension/test/table-bars.test.ts]
---

# Render the song table's bars with the framework

## Goal

The table's top bar (Close, Previous, the page text and Next), the filter bar (category, lowest and highest hearts), and the
footer (summary, the three play buttons and the result line) are rendered by framework components.

## Acceptance

- [ ] Tests are written first and fail before the module exists: the page text reads `Page X of Y`; Previous is disabled on the first page and Next on the last; the filter selects have the labels `Category`, `Lowest hearts` and `Highest hearts`; `Play selected (N)` is disabled when N is 0; `Play all matching (N)` and `Play all matching, shuffled (N)` are disabled when no rows match.
- [ ] Clicking a play button calls the host's play function with the ids, and the order `given` for play selected and play all matching, and `shuffle` for the shuffled button.
- [ ] The check passes: `npm --prefix extension run check` exits 0 with every test passing.

## Notes

- New file `extension/src/table-bars.ts`. Import `h` from `preact` and call it; no JSX.
- `export type TableBarsProps` holds the values the bars show (page, page count, the filter, the categories with their labels, the selected count, the matching count, the result text) and the callbacks: close, previous, next, change filter, select, play.
- `export function tableBars(props: TableBarsProps)` returns the bar elements. Keep the existing button and summary texts exactly, including `N songs, M selected`.
- Keep the existing class names: `fivehearts-table-bar`, `fivehearts-table-page`, `fivehearts-table-summary`, `fivehearts-table-result`.
- Run this test file alone while working, with its output sent to a file in the scratchpad, and read the totals from that file.
- Run the check once at the end, in the foreground, with a 600000 ms timeout, and read its totals from a file.

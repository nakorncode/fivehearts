---
id: 04
status: done
blocked_by: [02]
owns: [extension/src/table-bars.ts, extension/test/table-bars.test.ts]
---

# Render the song table's bars with the framework

## Goal

The table's top bar (Close, Previous, the page text and Next), the filter bar (category, lowest and highest hearts), and the
footer (summary, the three play buttons and the result line) are rendered by framework components.

## Acceptance

- [x] Tests are written first and fail before the module exists: the page text reads `Page X of Y`; Previous is disabled on the first page and Next on the last; the filter selects have the labels `Category`, `Lowest hearts` and `Highest hearts`; `Play selected (N)` is disabled when N is 0; `Play all matching (N)` and `Play all matching, shuffled (N)` are disabled when no rows match.
- [x] Clicking a play button calls the host's play function with the ids, and the order `given` for play selected and play all matching, and `shuffle` for the shuffled button.
- [x] The check passes: `npm --prefix extension run check` exits 0 with every test passing.

## Notes

- New file `extension/src/table-bars.ts`. Import `h` from `preact` and call it; no JSX.
- `export type TableBarsProps` holds the values the bars show (page, page count, the filter, the categories with their labels, the selected count, the matching count, the result text) and the callbacks: close, previous, next, change filter, select, play.
- `export function tableBars(props: TableBarsProps)` returns the bar elements. Keep the existing button and summary texts exactly, including `N songs, M selected`.
- Keep the existing class names: `fivehearts-table-bar`, `fivehearts-table-page`, `fivehearts-table-summary`, `fivehearts-table-result`.
- Run this test file alone while working, with its output sent to a file in the scratchpad, and read the totals from that file.
- Run the check once at the end, in the foreground, with a 600000 ms timeout, and read its totals from a file.
- Run: the test file failed before the module existed (module not found), then passed 14 of 14; the check exited 0 with 172 of 172 tests passing.
- Lead decisions after the run: the props hold the selected and matching video ids rather than counts, because play needs the ids, and the counts are derived from them. There is no `select` callback, because no bar control reports a select; select-all belongs to the rows. The scroll area sits between the filter bar and the footer, so `tableBars` takes an optional `body` prop and draws it there. A test checks that position.
- Lead re-ran after the `body` change: bars test file 15 of 15 and the full check 173 of 173, exit 0, read from the scratchpad files. The first full check failed on a type error in the new test, because `body` was typed as `VNode`; it is now `ComponentChildren`.

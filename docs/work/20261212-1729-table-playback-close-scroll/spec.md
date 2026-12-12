---
id: 20261212-1729-table-playback-close-scroll
status: active
created: 2026-12-12T17:29:02+07:00
kind: feature
---

# Song table: play buttons in two pairs, close on outside click, infinite scroll

## Problem

The song table has no shuffled choice for the selected songs, so the owner cannot play a selection in random order. Its
play buttons are one row of three. The table closes only with its Close button or Escape, and its rows come in pages of
100 that the owner has to click through.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Add Play selected shuffled. Group the four play buttons into two pairs: Selected (Play selected, Play selected shuffled) and All matching (Play all matching, Play all matching shuffled). | The owner asked for the shuffled choice and for two groups of two. | the owner's words, 2026-12-12 |
| D2 | A click on the dark area outside the table's panel closes the table. A click inside the panel does not. Escape and the Close button keep working. | The owner asked whether this was possible. It is, once the table has a panel inside its backdrop. | the owner's words, 2026-12-12 |
| D3 | Infinite scroll replaces pages. The table first shows 100 rows and shows 100 more each time the list nears its end. The Previous, Next and Page controls go. The footer shows Showing X of Y. | The owner asked for infinite scroll. The batch size of 100 keeps the current page size. | the owner's words, 2026-12-12; the batch size, assistant |
| D4 | Sorting, filtering and the All matching play set use every row, not only the rows on screen. | This keeps the current meaning of matching, which counts every row. | assistant |
| D5 | Play selected shuffled and Play all matching shuffled use the shuffle mode the play module already has. | The shuffle mode exists, so no new play path is needed. | assistant |

Withdrawn: a separate Close button in the top bar, because the outside click and Escape already close the table.

## Acceptance

- [ ] The footer holds two pairs, in this order: Play selected and Play selected shuffled, then Play all matching and Play all matching shuffled. Each shows its count. Checked by the table bar unit tests.
- [ ] Play selected shuffled plays the selected songs in shuffled order. Checked by a unit test that the shuffled selected button passes the shuffle mode to the play host.
- [ ] A click on the dark area outside the table's panel closes the table, and a click inside the panel does not. Checked by an end-to-end test, and by a unit test of the backdrop click.
- [ ] Escape and the Close button still close the table. Checked by the existing end-to-end tests.
- [ ] The table shows the first 100 rows, then 100 more as the list nears its end. Its footer shows Showing X of Y. Checked by unit tests of the two pure helpers that give the shown count and the next count. The end-to-end run checks it only if the fixture has more than 100 songs; otherwise the report says it was not checked end-to-end.
- [ ] Sorting, filtering and the All matching set use every row. Checked by a unit test.
- [ ] `npm --prefix extension run check` passes, and its totals are read from the output file.
- [ ] `npm --prefix extension run e2e` passes, and the table screenshot is looked at.

## Out of scope

- Column changes, links, inline hearts, sort arrows and the All category. A later work item covers them.
- Full mode with album art, which needs a research step first.
- Visual polish beyond the layout these changes need.

## Technical shape

The table's pure rules in the song table module give up the page cut. Two small pure helpers replace it: one gives the
rows to show for a shown count, and one gives the next shown count for a total. The table state keeps a shown count
that starts at 100 on open and returns to 100 whenever the filter or the sort changes. The table dialog wraps its
panel in a backdrop; a click whose target is the backdrop itself closes the table. The table body listens for scroll and
raises the shown count when the list nears its end. The table bars draw the two pairs of play buttons and the Showing
X of Y footer.

## Registration points

- None of the loom registration places is touched, because this change names no skill.
- Roadmap: not touched.

## Risks and unverified facts

- none

## Provenance

- The owner's words in chat, 2026-12-12: the play button groups, the outside-click question, infinite scroll.
- The table map of 2026-12-12, read from the table modules.

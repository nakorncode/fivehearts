---
id: 20261211-0926-song-table
status: active
created: 2026-12-11T11:10+07:00
kind: feature
---

# Song table with row selection

## Problem

The owner wants to see which songs were picked, with their hearts in each category, and choose some of them
before playing. Play by hearts can only play what its form selects.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | A "Show songs ›" entry on the Play by hearts page opens the table. It lists the songs that the page's category and hearts select. | The table shows what the form would play. | assistant |
| D2 | The columns are a checkbox, Song, Artist, Album, then one column for each category, in the order of the category list. A cell holds the hearts, or a dash for none. | The owner asked for hearts per category. | assistant |
| D3 | The table shows 100 songs per page, with Previous and Next. There is no virtual scrolling. | Paging is simple and easy to test; the roadmap left the choice open. | proposed by assistant |
| D4 | Select all selects the songs on the current page. Checked songs stay checked across pages. | Keeps the selection simple to reason about. | assistant |
| D5 | Play selected plays the checked songs, and Play all matching plays every song the filter selects. Both use the sort chosen on the Play by hearts page, and both use the same play as Fetch and play. The table stays open and shows the result. | One way to play, with the same sort. | assistant |
| D6 | Rows without a title ask the app for their details when their page shows; the rows refresh when the answer comes back. | Titles are kept on this device (R42) and are filled as needed. | assistant |
| D7 | The table covers nearly the whole screen with a two-unit margin. It is a dialog, closes with Close or Escape, and returns focus to the button that opened it. | The owner asked for a near full-screen view. | assistant |
| D8 | The table has no sort of its own; the sort is the one on the Play by hearts page. | Keeps this row small. | assistant |
| D9 | Clicks and keys in the table do not reach the app's own handlers. | Matches the menu. | noted by assistant |

## Acceptance

- [ ] The rows match the filter, the categories are columns, and the details come from storage. Test.
- [ ] Paging, select all on a page and selection kept across pages behave as D3 and D4 say. Test.
- [ ] The dialog renders the table, closes with Close and with Escape, and asks for the details of untitled rows. Test.
- [ ] Show songs opens the table; Play selected and Play all matching call the same play with the right songs and order. Test.
- [ ] `check` and the browser test pass, and the screenshot of the table is looked at.

## Out of scope

- Sorting by a column; editing hearts from the table; virtual scrolling.

## Technical shape

A pure module builds the rows and the paging and selection state. A dialog module renders it. The menu gets one
entry, and the page supplies the rows, the labels, the details loader and the play.

## Registration points

- none: no README, vision or store text names the table.

## Risks and unverified facts

- The details loader uses the same undocumented queue route as R40.
- A library of over 1,000 songs gives 11 pages; this is estimated, not measured.

## Provenance

- docs/ROADMAP.md, R43 and its note
- docs/work/20261211-0922-local-details/spec.md

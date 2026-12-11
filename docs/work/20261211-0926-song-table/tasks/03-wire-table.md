---
id: 03
status: done
blocked_by: [02]
owns: [extension/src/menu.ts, extension/src/page.ts, extension/test/menu.test.ts]
---

# Show songs entry and page wiring

## Goal

The Play by hearts page has a "Show songs ›" entry that opens the table with the form's filter, and the page
supplies the table with its rows, labels, details and play.

## Approach

In extension/src/menu.ts: add to MenuHost a method showSongs(filter: SongFilter), where SongFilter is imported
from the table dialog module. On the Play by hearts page, add a button with class fivehearts-show-songs and the
text "Show songs ›", placed below the Fetch and play button. Its click calls showSongs with the category, the
lowest and highest from bounds(), and the sort value. Keep the existing behaviour and the existing tests.

In extension/src/page.ts: keep state.details (already present). Create the dialog once with createTableDialog,
with host.rows(filter) = tableRows(state.library, state.details, filter.category, filter.lowest, filter.highest),
host.categories = categoryNames(state.library), host.label = the display name of each category ("Overall" for
the default, the name otherwise), host.loadDetails(ids) = fetch the queue entries for those ids with fetchEntries
over appQueue(document), then rememberDetails, and resolve; when appQueue is null, resolve at once. host.play(ids,
order) = playChoices with the ids mapped to { videoId, loved } from the library, the order, and rememberDetails. Pass
showSongs in the menu host as dialog.open.

Extend extension/test/menu.test.ts: the host stub gets showSongs; add one test that clicking the Show songs button
calls showSongs with the category and the bounds, and that the button text is "Show songs ›".

## Acceptance

- [x] The menu test passes, including the new test.
- [x] `npm --prefix extension run check` passes.

## Notes

The browser test is task 04. Read extension/src/page.ts before editing; keep the page's other behaviour unchanged.

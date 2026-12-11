---
id: 02
status: open
blocked_by: [01]
owns: [extension/src/table-dialog.ts, extension/test/table-dialog.test.ts]
---

# Table dialog

## Goal

A dialog module shows the song table, with paging, checkboxes and two play buttons, and asks for the details
of untitled rows.

## Approach

Create extension/src/table-dialog.ts exporting createTableDialog(host) and the types it uses. The host is:
rows(filter): SongRow[]; categories(): string[]; label(name): string (the text shown for a category name);
loadDetails(videoIds: string[]): Promise<void>; play(videoIds: string[], order: Order): Promise<string>.
The filter type is { category: string; lowest: number; highest: number; order: Order }; put it in this module
and export it.

The returned object has open(filter), close(), and isOpen(). open computes the rows, shows the first page, and
focuses the Close button; close restores focus to the element that had it before open. Rendering follows D2 to
D8 of the spec: a checkbox column, Song, Artist, Album and one column per category (label(name) as the header,
the hearts or a dash in each cell). Paging is 100 rows per page, with Previous and Next and a "Page x of y"
text. A select-all checkbox selects the songs of the current page. The footer shows "N songs, M selected", and
two buttons: "Play selected (M)" and "Play all matching (N)". Their result text appears in a span with class
fivehearts-table-result. After open and after each page change, untitled rows on the page are passed to
loadDetails, and when it resolves the dialog re-reads the rows and redraws.

The dialog is appended to document.body with the id fivehearts-table, role dialog, aria-modal true and the
label "Songs". Its root stops click, keydown and keyup from reaching the page. Escape closes it.

Create extension/test/table-dialog.test.ts with the jsdom setup of extension/test/menu.test.ts (read it first).
Test: the header texts, a row per song, the category headers using label(), paging buttons changing the page,
select all selecting only the page, the counts in the footer, Play selected calling play with the checked ids,
Play all matching calling play with every filtered id, loadDetails called with only the untitled ids of the
visible page, and Escape closing the dialog.

## Acceptance

- [ ] Every behaviour above is covered by a test in test/table-dialog.test.ts.
- [ ] `npm --prefix extension run check` passes.

## Notes

The menu entry and the page wiring are in task 03.

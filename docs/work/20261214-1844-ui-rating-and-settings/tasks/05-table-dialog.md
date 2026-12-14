---
id: 05
status: done
blocked_by: [03, 04]
owns: [extension/src/table-dialog.ts, extension/test/table-dialog.test.ts]
---

# Song table: the bar stays free, titles play, and the Columns menu reorders by grip handle or arrow keys

## Goal

The song table stops above the player bar. Its titles play their song. Its Columns menu lists the hideable columns with a
grip handle, and a column moves by pointer drag or by the arrow keys. The table draws its columns in the saved order.
Its five-icon groups use the shared rating style.

## Acceptance

- [x] The overlay rule has `inset: 0 0 var(--fh-bar, 0px) 0`, so its bottom edge is the top of the player bar. The panel's height is `96%` of the overlay. Test: `table-dialog.test.ts`.
- [x] The table's style string includes `CONTROL_CSS` and a rule `#fivehearts-table .fh-rating button { padding: 0; border: 0; background: none; }`, so the table's own button padding does not widen the rating groups. Test: `table-dialog.test.ts`.
- [x] A click on a song's title calls `playIds([videoId], "given")`, the same path the other play buttons use. Test: `table-dialog.test.ts`.
- [x] The Columns menu has one row for each hideable column, in the current order. Each row has a grip button with `aria-label` `Move <label>`. The Song column has no row. Test: `table-dialog.test.ts`.
- [x] Pressing ArrowUp or ArrowDown on a grip moves that column one place, saves the new order under `ORDER_KEY`, and redraws. The table's header and body draw in that order. Test: `table-dialog.test.ts`.
- [x] Song stays the first header and first data column whatever the saved order says. Test: `table-dialog.test.ts`.
- [x] Dragging a grip with the pointer moves its column to the row under the pointer, and the order is saved on release. This is checked by a unit test of the drop-index function, which is exported for it. Test: `table-dialog.test.ts`.

## Notes

- The current file builds the Columns menu in `columnsMenu` (around lines 207 to 245) and the header from `columnsFor` in the view (around lines 253 to 258). Replace the header's column list with `orderedColumns(columnsFor(host.categories()), order)`, where `order` is loaded with `loadOrder(storage)` when the table opens, the same way the hidden list is loaded.
- Keep a signal for the saved order. `moveColumn` changes it and `saveOrder` writes it. Use `deviceStorage()` as `toggleColumn` does.
- The grip is a `button` with the class `fh-grip`, holding this SVG built with `h` (no markup string):
  `viewBox="0 0 24 24"`, `width="1em"`, `height="1em"`, `aria-hidden="true"`, and six circles with `r="1.5"`, `fill="currentColor"`, `stroke="none"` at (9,6), (15,6), (9,12), (15,12), (9,18) and (15,18).
- Keyboard: on `keydown` of ArrowUp or ArrowDown on a grip, call `event.preventDefault()`, move the column by one (ArrowUp is earlier), save, and redraw.
- Pointer: on `pointerdown` on a grip, remember the column id. On `pointermove`, find the index of the row under the pointer from the rows' `getBoundingClientRect()` midpoints and move the column there with `moveColumn`. On `pointerup` or `pointercancel`, stop and save once. Export a pure function `dropIndex(rectsMidY: number[], pointerY: number): number` that returns the index of the first row whose midpoint is below the pointer, and use it there. Test that function directly.
- Overlay CSS: change the existing `#fivehearts-table` rule's `inset: 0` to `inset: 0 0 var(--fh-bar, 0px) 0`, and set the panel's height to `96%` in place of `96vh`.
- Title: in the table row props, pass `onPlay: (videoId) => { void playIds([videoId], "given"); }`, using the function the play buttons already call. Check its real name and signature in the file before you write the call.
- Tests first, in `test/table-dialog.test.ts`: the overlay rule, the table style rules, the title click, the grip rows, the arrow-key move with its saved order, Song staying first, and `dropIndex`. Run `node --test test/table-dialog.test.ts` from `extension/`, output to a file in the scratchpad, and read the totals from it.
- At the end run `npm --prefix extension run check` in the foreground with a 600000 ms timeout, output to a file in the scratchpad. It must pass.
- Do not write HTML strings. Do not change any other file. Do not change this task's status or ticks.

## Result

- Files changed: `extension/src/table-dialog.ts`, `extension/test/table-dialog.test.ts`, this file's Result section.
- Tests: `node --test test/table-dialog.test.ts` ran 41 tests, 41 pass, 0 fail. Before the change the file failed to load (no `dropIndex` export), as expected.
- Check: `npm --prefix extension run check` passed; 415 tests pass, 0 fail.
- Title play calls `playIds([videoId], "given")`, the same function the other play buttons use.
- Order: the saved list holds the hideable columns only; `orderedColumns` keeps Song first. A key press saves at once; a drag saves on pointer release.
- Added beyond the spec, for layout only: a `.fivehearts-table-row` flex rule and a `.fh-grip` reset rule in the table style, so the grip row lays out and the grip has no button frame.

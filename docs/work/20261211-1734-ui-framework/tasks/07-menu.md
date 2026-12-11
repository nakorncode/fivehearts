---
id: 07
status: done
blocked_by: [06]
owns: [extension/src/menu.ts, extension/test/menu.test.ts]
---

# Move the menu's controller onto the framework

## Goal

`createMenu` keeps its public API (`MenuHost`, `Menu`, and the returned functions). The logo button, the rating chip, the
open and close state, the key isolation and the status line are driven by framework signals, and the panel comes from the
panel module of task 06.

## Acceptance

- [x] The menu's behaviour is unchanged: the logo opens and closes the panel with `aria-expanded` set; Escape and the other keys inside the menu do not reach the app; the chip shows the playing song's hearts for the active category; a category edit, delete or create calls the host and refreshes the list.
- [x] The menu's unit tests keep their assertions on behaviour, and only the DOM access changes where the framework changes it. Every test passes.
- [x] The hand-written list and chip builders of the old menu code are gone from the module.
- [x] The check passes: `npm --prefix extension run check` exits 0 with every test passing.

## Notes

- Keep the exported names `createMenu`, `Menu` and `MenuHost`, and keep the functions that the page calls (`refresh` and the rest) with the same signatures.
- Hold the open state and the status text in signals; `refresh` writes the signals and the framework renders the changes.
- Mount the panel and the chip into the same containers the menu creates today, with the same ids and classes.
- Update `extension/test/menu.test.ts` where the DOM access changes. Use the same flush helper as the table tests. Do not weaken any assertion on behaviour.
- Run this test file alone while working, with its output sent to a file in the scratchpad, and read the totals from that file.
- Run the check once at the end, in the foreground, with a 600000 ms timeout, and read its totals from a file.
- Ran `menu.test.ts` alone: 4 of 4 pass. Check: exit 0, 181 of 181 pass, no "error TS". The test file needed no change; its reads come after a synchronous draw.
- Logo: plain element, as now (`aria-expanded` set in show). Chip: Preact view in its own `display: contents` container, so the chip builder is gone. Preact's render is asynchronous, so `paint()` calls `render()` synchronously after the signals are written; `categories.test.ts` (not owned here) needs the panel and the hidden flag at once.
- Lead change after the run: `menuPanel` takes an optional `hidden` prop (in `menu-panel.ts`), and the controller passes it. The run had set `hidden` on the vnode's props after the call instead. Checked: menu, panel and categories tests 21 of 21; check 181 of 181, exit 0.
- Lead decision, kept: the synchronous `paint()` stays. The signals hold the state, but the synchronous draw is a compromise for `categories.test.ts`, which this task does not own. Review may want that test to flush instead.

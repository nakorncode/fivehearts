---
id: 05
status: done
blocked_by: [03, 04]
owns: [extension/src/table-dialog.ts, extension/test/table-dialog.test.ts]
---

# Mount the song table from the framework views

## Goal

`createTableDialog` keeps its public API (`open`, `close`, `isOpen`) and its host interface, and mounts the table rows and
bars into the dialog through the framework. The hand-written DOM code of the old dialog is removed.

## Acceptance

- [x] The table's behaviour is unchanged: the unit tests of the table keep their assertions on behaviour, and only the DOM access changes where the framework changes it. Every test passes.
- [x] Escape closes the table; clicks and keys inside it do not reach the app's own handlers; closing and reopening starts with the selection cleared.
- [x] A filter change or a header click re-renders the rows and bars from the state of task 02, and the rows of the visible page get their details loaded when they are untitled.
- [x] The old hand-written DOM builders are gone from the module.
- [x] The check passes: `npm --prefix extension run check` exits 0 with every test passing.

## Notes

- Ran `node --test test/table-dialog.test.ts` alone: 14 of 14 pass. The check exited 0 with 173 of 173 tests passing and no "error TS".
- Render approach: one function component `View` in `table-dialog.ts` reads the state signals and the result signal while it renders, so a signal change re-renders it. `open` and `close` call `render` directly, so the DOM is ready at once; the signal re-render is asynchronous, so the tests flush before they read the DOM after a change.
- Lead change after the run: `loadMissing` must keep the selection and the page, but `applyFilter` clears both. `refreshRows` therefore sets `rows` directly with `sortRows` and clamps the page with `pageOf`, with no save and restore. This is a deviation from the rule above: the dialog writes the `rows` signal itself for this one case. The check passed 173 of 173 and the dialog test file 14 of 14 after the change. Review should decide whether a `refreshRows` function belongs in `table-state.ts`.

- Keep the exported names `createTableDialog`, `TableDialog`, `TableHost` and `TableFilter` (the last is re-exported from the state module).
- Build the state with `createTableState` and change it only through `applyFilter` and `applySort`.
- Mount with the framework's `render` into one container inside the dialog element. The container and the dialog keep their current ids and classes.
- `loadMissing` and the session counter keep their current rules: a details answer that arrives after a close is ignored.
- Update `extension/test/table-dialog.test.ts` where the DOM access changes. Add a flush helper that waits for the render before it asserts. Do not weaken any assertion on behaviour.
- Run this test file alone while working, with its output sent to a file in the scratchpad, and read the totals from that file.
- Run the check once at the end, in the foreground, with a 600000 ms timeout, and read its totals from a file.

---
id: 08
status: done
blocked_by: [05, 07]
owns: [extension/src/page.ts, extension/test/no-html-strings.test.ts]
---

# Wire the page to the new modules and guard against HTML strings

## Goal

The page works with the moved menu and table, with only the wiring it needs to change. A guard test fails if any source
file writes HTML strings into the page.

## Acceptance

- [x] Tests are written first: the guard test fails on a sample source text that contains an `innerHTML` assignment, and passes on the current source. Test it on a temporary sample file under the scratchpad, not in the source tree.
- [x] The guard finds none of these in the source files: `innerHTML`, `insertAdjacentHTML`, `outerHTML`, `dangerouslySetInnerHTML`, `createContextualFragment`, `eval(`, `new Function`.
- [x] `page.ts` changes only where the new modules need it, and no DOM code that is outside the menu and the song table changes.
- [x] The check passes: `npm --prefix extension run check` exits 0 with every test passing.

Notes:
- Red stage: with the scan function removed, `node --test test/no-html-strings.test.ts` failed 3 of 3 with "scanFolder is not defined" (scratchpad guard-red.txt). Green: guard test 3 pass, 0 fail (guard-work.txt).
- Page test alone: 2 pass, 0 fail (page-work.txt). `page.ts` is unchanged; the source scan found no forbidden term.
- Check: exit 0, 184 tests pass, 0 fail, no "error TS" (check-task08.txt).

## Notes

- New test file `extension/test/no-html-strings.test.ts`. It reads every `.ts` file under the source folder, skips the test folder, and checks each line for the names above. Keep comments in the source free of those names, or the guard will catch them.
- Read the page module's imports and its calls to the menu and the table, and change only what the new signatures need, which should be nothing.
- Run the guard test and the page test alone while working, with their output sent to files in the scratchpad, and read the totals from those files.
- Run the check once at the end, in the foreground, with a 600000 ms timeout, and read its totals from a file.

---
id: 03
status: done
blocked_by: []
owns: [extension/test/categories.test.ts, extension/test/menu.test.ts]
---

# Add the waits that task 01 missed

## Goal

Every test that reads the menu's DOM after a change waits one turn first, so the two test files pass with the synchronous draw removed from the menu module.

## Acceptance

- [x] `extension/test/menu.test.ts` run alone passes 4 of 4, with the menu module as it now is (the synchronous draw removed).
- [x] `extension/test/categories.test.ts` run alone passes 9 of 9, with the menu module as it now is.
- [x] Every read of the menu's DOM after a click, a key, a refresh or a setup call is preceded by a flush call, in both files. The reads that failed were: the first chip read after setup in the chip test, and the reads after the clicks in the rename, choose, delete and delete-keeps-other-tab tests.
- [x] No assertion is changed, removed or added, and the number of tests in each file is unchanged.
- [x] The check passes: `npm --prefix extension run check` exits 0 with every test passing.

## Notes

- The menu module is owned by task 02 and must not change in this task. Its change is already in the working tree, uncommitted; do not revert it.
- The flush helper already exists in both files (added by task 01). Reuse it.
- The reads that failed, from the run of task 02: extension/test/menu.test.ts, the chip test, reads the chip's text right after setup's refresh, with no wait; extension/test/categories.test.ts, four tests (rename, choose, delete, and delete keeps the other tab), read the menu's list or hidden flag right after a click, with no wait.
- A test that calls the menu's functions directly (for example a refresh through the setup) also needs a flush before it reads.
- Run each file alone, with its output sent to a file in C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad (for example categories-wait3.txt and menu-wait3.txt), and read the totals from the files.
- Run the check once at the end, in the foreground, with a 600000 ms timeout, sending its output to check-task03-menu.txt in the same folder, and read the totals from that file.
- Run alone: menu.test.ts 4 pass, 0 fail; categories.test.ts 9 pass, 0 fail (scratchpad menu-wait3.txt, categories-wait3.txt).
- Flushes added: menu.test.ts 3 (Overall test after setup, Show songs test after the logo click, chip test after setup); categories.test.ts 10 (after each setup `run()` and after each click or press in the rename, choose, menu-opens, delete and delete-keeps tests). Menu-opens and choose got flushes beyond the listed failures, because they read menu DOM right after setup or click. Left alone: the pure-function tests (no DOM), the `log.shows` read (host stub), and the localStorage reads (storage). The check exits 0 with 186 of 186 passing (scratchpad check-task03-menu.txt).

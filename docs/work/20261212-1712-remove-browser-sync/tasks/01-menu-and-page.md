---
id: 01
status: done
blocked_by: []
owns: [extension/src/menu.ts, extension/src/menu-panel.ts, extension/src/page.ts, extension/src/reset.ts, extension/test/menu.test.ts, extension/test/menu-panel.test.ts, extension/test/reset.test.ts]
---

# Drop the sync from the menu and page; add the leftover-key clean-up

## Goal

When this task is done, the menu and the page use no sync code. Reset everything has no sync gate. The page removes
the two leftover sync keys once on start. Nothing in the menu, the page or the reset module imports the syncer. The
sync modules still exist after this task; task 02 deletes them.

## Acceptance

- [x] The menu panel has no sync checkbox, no sync label, no sync props (sync, onSync, resetAllowed) and no hint "Turn off Sync with browser account first.". Settings lists, in order, Back, Export ratings, Import ratings, Danger and the status line. The Danger note keeps its first two sentences only: "Reset total views deletes only the play counts. Reset everything deletes every rating, category, song detail and loved date on this device."
- [x] The status line uses the class `fivehearts-status`, in the panel and in the menu's style text. No node or style rule names `fivehearts-sync` or `fivehearts-sync-status`.
- [x] The menu host has no sync option. The menu controller tracks no sync state and does not call enable.
- [x] The page has no import of the syncer or the relay, no sync timer, no startup sync run, no sync option passed to the menu, and no refusal in Reset everything for sync. Its storage-blocked behaviour does not change.
- [x] At page start the page calls the clean-up once with its guarded storage. With null storage the call does nothing and does not throw.
- [x] The reset module's device keys equal, by value, the library, category, song detail and play keys, in that order, and nothing else. It does not import the syncer.
- [x] The reset module exports the two leftover keys, the sync flag key and the sync base key, as literal strings, and a clean-up function that removes exactly those two keys from a storage and nothing else.
- [x] Unit tests in the menu, menu panel and reset test files are updated and pass. Each of the three files runs alone, with its output sent to a file, and the totals are read from that file.
- [x] `npm --prefix extension run check` passes after this task, and its totals are read from the output file.

## Notes

- Read the menu, menu panel, page and reset modules and their three test files before any edit.
- Names to remove: the syncer and its create function, the relay transport, the sync timer and its scheduling
  function, the startup sync run, the sync-off refusal message constant, the sync option and its state, the sync
  checkbox and its test selector. Rename the status line class as the acceptance says.
- The clean-up is a new function in the reset module. Its two keys are the strings `fivehearts.sync.v1` and
  `fivehearts.syncbase.v1`. Add a unit test that it removes both, leaves the library, category, song detail and play
  keys unchanged, and does nothing on an empty storage.
- The page call wraps the clean-up in the same guard the page already uses for its other storage calls, so that a
  blocked storage does not stop the page.
- Reword the page and reset comments that name sync, such as the one about "the synced copy". Keep a comment only
  where it still explains the code.
- In the menu test file, remove the tests of the sync checkbox and of the reset gate. Keep the tests of the Settings
  order, the Danger flow, the typed phrases and the export and import status. Where a test counted the Settings
  items, count the new items.
- Keep Preact calls with `h()` and no HTML strings; a test in the check enforces that.
- Run the three test files one at a time while you work, and send each run's output to a file. Run the check once
  at the end in the foreground with a 600000 ms timeout, and send its output to a file too.
- Closed: `node --test` on the menu, menu panel and reset test files, each alone, reported 9, 17 and 16 passing with 0 failing. `npm --prefix extension run check` reported 244 passing, 0 failing, with no type errors. The end-to-end suite was not run here, as the task says.

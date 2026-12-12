---
id: 20261212-1712-remove-browser-sync
status: done
created: 2026-12-12T17:12:00+07:00
kind: feature
---

# Remove browser sync; keep export and import as the only transfer

## Problem

The "Sync with browser account" option copies the ratings into the browser's synced storage. The owner has decided
to stop syncing for now, because the cross-device behaviour is still unverified and the third-party options were not
chosen. Ratings should move between browsers only through the export and import files, so the menu and the
extension should stop carrying the sync code.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Remove the browser sync: the bridge, the relay, the merge, the syncer, the Settings checkbox, the sync status and messages. | The owner decided to stop syncing for now. The cross-device path is unverified. | the owner's words, 2026-12-12 |
| D2 | Export ratings and Import ratings stay in Settings, and the file format does not change. | They are the only transfer the owner keeps, and the format already has tests. | the owner's words, 2026-12-12 |
| D3 | Remove the storage permission and the bridge content script from the manifest. | Only the bridge and the sync code use the browser's synced storage. A permission nothing uses should not be requested. | assistant |
| D4 | On each page start, remove the local keys for the sync flag and the sync base, once they exist. The library, categories, song details and play counts are not touched. | The base is a merge snapshot and the flag only says sync is on. Neither holds a rating that is not also in the library, and leaving the base would keep a second copy of the ratings on the device. | assistant |
| D5 | The copy the browser already holds in the user's account is not deleted. | Deleting it needs the storage permission that D3 removes, and removing data from the owner's account needs the owner's yes. The report says where it stays. | assistant |
| D6 | Reset everything has no sync gate and no hint. It deletes the library, category, song detail and play keys. | Once sync is gone no synced copy can bring the ratings back, so the gate protects nothing. | assistant, following D1 |
| D7 | The status line keeps its text and takes the class name `fivehearts-status`, in the code and in the tests. | The line now reports only exports, imports and resets, and the old class name would mislead the next reader. | assistant |
| D8 | The Danger note keeps its first two sentences and drops the sentence about the synced copy. | That sentence describes the removed sync. | assistant |

Withdrawn: deleting the synced copy from code, because it needs the storage permission that D3 removes; keeping the
storage permission only for that, because it asks for more than the feature needs.

## Acceptance

- [x] No file in the source, the tests, the build script or the manifest names the browser storage, the bridge, the relay or the syncer: `grep -rn "chrome.storage\|relay\|bridge\|syncer" extension/src extension/test extension/build.ts extension/manifest.json` prints nothing.
- [x] The built manifest asks for no permission and declares one content script, for the page, in the page's own world. Checked by the build unit test.
- [x] Settings lists, in order, Back, Export ratings, Import ratings, Danger and the status line, with no checkbox. Checked by the menu unit tests and the end-to-end test.
- [x] Danger holds Reset total views and Reset everything with their typed phrases. Reset everything is always enabled, and no sync hint shows. Checked by unit and end-to-end tests.
- [x] Opening the page with the two leftover keys set removes both keys once and leaves the library, categories, song details and play keys as they were. Checked by a unit test and an end-to-end test.
- [ ] Export ratings and Import ratings keep working. The export and import unit tests pass. This item first named an end-to-end export test, which the suite never had; the report says so.
- [x] Reset everything removes the library, category, song detail and play keys. Checked by the reset unit test and the end-to-end test.
- [x] `npm --prefix extension run check` passes, and its test totals are read from the output file.
- [x] `npm --prefix extension run e2e` passes, and the screenshots are looked at and described in the report.
- [x] The extension README, the store text and the glossary no longer describe the browser sync or the storage permission. Checked by reading them, and by `grep -in "sync" extension/README.md extension/STORE.md GLOSSARY.md` showing only lines that are still true.

## Out of scope

- Any third-party sync. The research records stay, and no backend is chosen or built.
- Deleting the copy the browser already holds in the user's account (D5).
- Changing the export or import file format.
- The wording and phrases of the Danger section, which were settled in the earlier typed-phrase work item.
- Roadmap row R17 (sync between devices, deferred) and the history records of the earlier sync work items. The owner has not dropped R17, so the row stays as it is.
- Checking the menu on the live YouTube Music site. The owner checks it by hand.

## Technical shape

The change removes the browser sync as one set: the bridge that runs in the extension's isolated world, the relay
that answers the page, the merge, and the syncer that runs them. The menu drops its sync option, its sync status and
its reset gate. The page drops its sync timer and its startup run, and calls a one-time clean-up of the two leftover
keys at start, through the same guarded storage it already uses for the library. The reset's device keys shrink to
the four that hold this device's data. The manifest drops the storage permission and the bridge script, and the
build drops the bridge entry.

The work splits into four tasks, run in order. Task one removes the sync from the menu and page and adds the
clean-up. Task two deletes the sync modules and changes the manifest and build. Task three updates the end-to-end
tests. Task four is text only, owned by the lead: the README, the store text and the glossary.

## Registration points

- Skill table, install lines, managed block, lock file and skill tests: not touched. This change names no skill.
- Glossary: touched by task four. It defines the sync store and says song details are never synced; both lines go stale.
- Store and README text: touched by task four.
- Roadmap: not touched. Row R17 stays deferred, as Risks says.

## Risks and unverified facts

- The copy the browser already holds stays in the owner's browser account after this change (D5). Settled by the owner, who decides whether to clear it by hand; the report gives the steps to check it.
- The manifest change removes a permission, which Chrome may not show in an install prompt. Undecided only as an unverified fact: settled by installing the new build over the old in a test profile and reading the prompt.
- The open work item 20261210-1320-song-video-mode sits `open` on its own loom branch, not `active`. Its one task owns the whole extension source and test folders, so it will conflict with this change when it is worked. The overlap rule covers only active items, so this run goes on. Settled by the owner's order of the work.
- The end-to-end run is red from task one until task three, because its tests still look for the sync checkbox. The run checks it at task three and again before the review.
- The run checks the fixture page only. The live site is checked by the owner.

## Provenance

- The owner's words in chat, 2026-12-12: remove the browser sync for now, and keep only the export and import files.
- Research records 20261212-1240-sync-real-use (sync works in one profile; cross-device behaviour not verified), 20261212-1624-third-party-sync-options and 20261212-1708-github-gist-sync-store (no backend chosen).

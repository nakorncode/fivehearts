---
id: 20261212-1240-menu-settings-danger
status: active
created: 2026-12-12T12:40+07:00
kind: feature
---

# Move export and import under Settings, and add a Danger reset

## Problem

The menu lists Export ratings and Import ratings next to the everyday items, so a rare action sits where a
slip is easy. The owner also wants one place that deletes everything this device stores about the ratings,
kept apart from the everyday items and marked as dangerous.

## Decisions

| # | Decision | Why | Source |
|---|---|---|---|
| D1 | Export ratings and Import ratings move into a Settings entry that opens a view holding both, and leave the main list. | The owner asked for a Settings entry that holds export and import. | the owner's words, 2026-12-12 |
| D2 | A Danger entry opens a view whose one action is Reset everything. | The owner asked for a special Danger menu that deletes all history and ratings. | the owner's words, 2026-12-12 |
| D3 | Reset everything asks once with the browser's confirm dialog, as deleting a category already does. | The app already confirms a delete this way, and reusing it adds no new state. | assistant |
| D4 | Reset everything is refused while Sync with browser account is on: its button is disabled with a hint, and the page refuses too. | With sync on, the browser's synced copy restores the ratings at once; the existing end-to-end test "ratings come back from the browser's sync store" shows that path. | assistant |
| D5 | Reset everything clears this device's ratings, loved dates and categories, sets the active category back to Overall, and clears song details and the sync base. It keeps the sync on or off setting and the browser's synced copy. | These are the stored items that hold this device's data, read from the storage keys of the library, details and syncer modules. | assistant |
| D6 | Reset does not change the browser's synced copy, so turning sync on after a reset brings the ratings back. The Danger view says so. | Turning sync on merges the copy in; deleting the copy would also empty the other devices. | assistant |
| D7 | The panel opens on the main view, and closing it returns to the main view. | A reopened menu must not land on Danger. | assistant |
| D8 | Play counts are not part of this item. The item that adds them extends the reset. | The owner asked for play counts as a later item. | the owner's words, 2026-12-12 |

Withdrawn: keep Export and Import on the main list (rejected by D1); a typed confirmation word (rejected by D3,
because the confirm dialog already exists in this app).

## Acceptance

- [ ] The main menu lists Settings and Danger, and no longer lists Export ratings or Import ratings. Proof: `npm --prefix extension run test`, the menu panel cases, and the menu screenshot.
- [ ] The Settings view has a Back button, Export ratings and Import ratings. Back returns to the main list. Export still saves fivehearts-ratings.json as before. Proof: the menu panel cases, and reading that the export code did not change.
- [ ] The Danger view explains what is deleted and that the synced copy stays, and has a Reset everything button. Proof: the menu panel cases, and the Danger screenshot viewed.
- [ ] Reset everything is disabled while sync is on, with the text "Turn off Sync with browser account first.". Proof: the menu panel cases and the end-to-end test.
- [ ] Reset everything asks once. After OK it removes the four device keys and the hearts show Overall with none set. Cancel changes nothing. Proof: the reset cases, and the end-to-end test.
- [ ] After a reset with sync off, turning sync on brings the ratings back. Proof: the end-to-end test.
- [ ] The panel opens on the main view, both after a visit to Danger and after closing. Proof: the menu cases.
- [ ] `npm --prefix extension run check` exits 0 with every test passing, and `npm --prefix extension run e2e` exits 0 with every test passing. Proof: both output files, read for their totals, and the two screenshots viewed.

## Out of scope

- Play counts, last played times and the total views reset. They come in a later item.
- The sync research and any change to how sync works.
- The file format of export and import.
- The look of the main list beyond the two entries moved out of it.

## Technical shape

One pure helper decides which storage keys a reset deletes, and is tested alone. The panel draws three views
(main, Settings, Danger) from one state, and gets whether reset is allowed as a prop. The controller keeps the
view, resets it on open and close, and passes the reset to the page. The page refuses while sync is on, asks
once, clears the keys, and redraws its own state.

## Registration points

- None. The change touches no README skill table, no install line, no managed block of the instruction file,
  no copy or lock file from the sync, no glossary term, and no test that names skills.

## Risks and unverified facts

- The restore after a reset (D6) is read from the sync code. The end-to-end test in the third task checks it on
  a local browser profile. Two-device behaviour is not checked here; see the sync research record of this run.
- The confirm dialog must be accepted by the end-to-end test; without it the test waits for ever.
- undecided: none.

## Provenance

- The owner's order in chat, 2026-12-12, for the Settings entry, the Danger entry and the later play counts.
- The sync research record of this run, 20261212-1240-sync-real-use, for the sync behaviour in D4 and D6.
- The end-to-end test "ratings come back from the browser's sync store after the site data is cleared", which shows the restore path of D4.

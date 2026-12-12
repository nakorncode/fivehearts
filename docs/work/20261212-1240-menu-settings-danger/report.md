---
work_item: 20261212-1240-menu-settings-danger
created: 2026-12-12T12:54+07:00
---

# Report: Move export and import under Settings, and add a Danger reset

## Result

Export ratings and Import ratings now sit under a Settings entry, not in the main list. A Danger entry opens a
view with one action, Reset everything. It deletes this device's ratings, loved dates and categories (except
Overall), song details and the sync base, and it puts the active category back to Overall. It asks once. It
cannot run while Sync with browser account is on, because the browser's synced copy would bring the ratings back
at once. The end-to-end test also found a bug in the sync checkbox, which is fixed. Not done: play counts and the
total views reset (a later item), and any check of sync across two computers (see Needs you).

## Try it

1. Run `npm --prefix extension run check`. Expect every test to pass: 200 of 200.
2. Run `npm --prefix extension run e2e`. Expect 11 of 11 to pass. It needs `npx playwright install chromium` once, as AGENTS.md says.
3. Open `extension/e2e/screenshots/menu.png`. Expect the main list to show Show songs, the categories, + Create category, Settings ›, Danger › and the sync checkbox, with no Export or Import items.
4. Open `extension/e2e/screenshots/danger.png`. Expect the Danger zone, a disabled Reset everything button, and the line "Turn off Sync with browser account first.".

## Checked

- The main menu lists Settings and Danger, and no Export ratings or Import ratings: ran, the menu panel tests and the menu screenshot viewed.
- The Settings view has Back, Export ratings and Import ratings, and the export code did not change: ran, the menu panel tests; the export code was read as unchanged.
- The Danger view explains the deletion and the synced copy, and has Reset everything: ran, the menu panel tests; the Danger screenshot viewed.
- Reset everything is disabled while sync is on, with the hint: ran, the menu panel tests and the end-to-end test.
- Reset everything asks once; OK removes the four device keys: ran, the reset tests and the end-to-end test. Cancel changes nothing: read, the code returns before any change when the dialog is cancelled; no test cancels it.
- After a reset with sync off, turning sync on brings the ratings back: ran, the end-to-end test.
- The panel opens on the main view after a visit to Danger and after closing: ran, the menu test.
- `npm --prefix extension run check` exits 0 with 200 of 200 tests passing, and `npm --prefix extension run e2e` exits 0 with 11 of 11 passing: ran, both output files read; both screenshots viewed.

## Unsure choices

- Turning sync on after a reset brings the ratings back (D6). The reset does not delete the browser's synced copy,
  because deleting it would also empty your other devices. The cost: a reset is not final while sync can still be
  turned on later. The Danger view says so.
- Reset is refused while sync is on (D4). The cost: sync must be turned off before a reset.

## Undo

Revert the commits of this item with `git revert`, newest first: the close commit, `3b25ab1` (reset message fix),
`dd7a341` (end-to-end test), `300ad71` (sync checkbox fix), `0b82d89` (Settings and Danger), `d85a84b` (reset
keys) and `058074a` (spec and tasks).

## Needs you

- Decide whether D6 is acceptable. If a reset must be final, the browser's synced copy must be deleted too, and that
  would also empty your other computers. Tell me, and I will change it.
- Check sync across two computers signed in to the same Chrome account. The steps are in the sync research record
  [20261212-1240-sync-real-use](docs/research/20261212-1240-sync-real-use.md). Nothing in this item tests that.

## Lessons

- The unit test for the sync checkbox did not keep the menu open, so it missed a stale checkbox that the end-to-end test caught. Keep at least one menu test that redraws while the menu stays open.
- The first end-to-end failure looked like a new test's fault. A logged run of the failing wait showed the product bug, so log the state of a failing wait before changing a test.

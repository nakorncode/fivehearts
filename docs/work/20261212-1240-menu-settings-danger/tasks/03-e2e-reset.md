---
id: 03
status: done
blocked_by: [02]
owns: [extension/e2e/extension.test.ts]
---

# Check the Danger reset and the restore on the local browser

## Goal

The end-to-end suite proves that Reset everything is disabled while sync is on, deletes this device's ratings
after one confirmation with sync off, and that turning sync on afterwards brings the ratings back.

## Acceptance

- [x] A new end-to-end test covers, in this order: a rating is set; sync is turned on and the status shows Synced; Danger › shows Reset everything disabled with the hint; the danger view is screenshot to `danger.png`; sync is turned off; Reset everything, with the dialog accepted, removes the ratings from the device; sync is turned on again and the ratings come back.
- [x] The new test is inserted before the test named "ratings come back from the browser's sync store after the site data is cleared", and it leaves sync off at its end.
- [x] `npm --prefix extension run e2e` exits 0 with every test passing, read from its output file.
- [x] The file `extension/e2e/screenshots/danger.png` is written and viewed by the lead.

## Notes

- Run 1 (`e2e-reset.txt`): 11 tests, 10 pass, 1 fail. The failing test was "ratings come back from the browser's sync store after the site data is cleared", at its first wait for Synced after the checkbox click.
- Cause, found by a logged run of the pair of tests (`e2e-pair.txt`, `diag.txt`): the checkbox showed checked while the stored sync key was off, because the menu's sync signal was stale after a change made while the menu stayed open. The product fix is task 04, and the new test is unchanged.
- Run 2 (`e2e-full.txt`, after task 04): 11 tests, 11 pass, 0 fail, exit 0. `danger.png` and `menu.png` were viewed by the lead.

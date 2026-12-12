---
id: 04
status: done
blocked_by: [02, 03]
owns: [extension/e2e/extension.test.ts]
---

# Update the end-to-end menu steps to the new layout and the typed phrases

## Goal

Every end-to-end test reaches the sync checkbox, the Danger view and the two resets through the new layout, and the two
resets are confirmed by typing.

## Acceptance

- [x] Two helpers are added near `openTable`: `openSettings()` opens the menu if it is closed, clicks `button.fivehearts-to-settings`, and waits for `input.fivehearts-sync`; `openDanger()` calls `openSettings()` and then clicks `button.fivehearts-to-danger`, and waits for `button.fivehearts-reset`.
- [x] Every test that clicks `input.fivehearts-sync`, reads the sync status, or clicks the Danger or reset buttons calls the right helper first. The sync tests and the "ratings come back" test use `openSettings()`; the Danger test and the play-reset test use `openDanger()` or `openSettings()` as their path needs.
- [x] The Danger reset test answers the prompt with `delete everything` and the play-reset step answers it with `delete views`: `page.once("dialog", (dialog) => dialog.accept("delete everything"))` before the click.
- [x] The Danger reset test also checks the refusal once: before the right phrase, it answers the prompt with `delete` and asserts that the ratings are unchanged and that the status shows "Nothing was deleted: type the phrase exactly to confirm.". Then it answers with the right phrase.
- [x] The menu screenshot is taken on the main list, and `danger.png` is taken in the Danger view with the disabled button and the hint, as before.
- [x] The play test's table steps are unchanged; only its reset path changes to Settings › Danger › Reset total views.
- [x] The test count does not change unless a step needs its own test; the refusal check is part of the Danger reset test.
- [x] `npm --prefix extension run e2e` passes every test: 12 of 12, exit 0, output in `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad\e2e-final.txt`.
- [x] `danger.png` and `menu.png` are written by the run; the lead viewed them: the main list and the Danger view show the new layout.

## Notes

- Read `extension/e2e/extension.test.ts` in full first. The menu steps are in the sync tests, the Danger test, the notice test and the play test. Follow the file's patterns.
- The menu's sync status line is in the main list too (class `fivehearts-sync-status`), so a notice from the page shows there.
- Do not change any other file. Do not run `git add` or `git commit`; the lead commits.
- Run the new or changed tests alone first, with `--test-name-pattern`, and fix only what the new layout requires. Do not weaken an assertion.
- Do not run the unit suite here; the lead runs the whole check.
- Single runs (one name each): "Danger reset removes" pass 1/1; "song plays are counted" pass 1/1; "ratings come back" FAIL 0/1, line 398 waitForFunction timed out after reload. A fresh profile has no ratings alone, so this test needs the earlier rating tests; not rerun. Its first lines are the same on master (it reads the library the earlier tests left), so this order dependency was there before this item.
- The lead changed the Danger test's `finally` block: it closes the menu first, then opens Settings before it clicks the checkbox, so a failure inside Danger does not hide the real error.
- Full run by the lead after that change: `check` 244 of 244 passing, `e2e` 12 of 12 passing, both exit 0.

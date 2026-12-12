---
work_item: 20261212-1405-menu-danger-under-settings
created: 2026-12-12T14:15+07:00
---

# Report: Move Sync and Danger under Settings, put Reset total views under Danger, and confirm resets by typing

## Result

The menu's first screen is shorter. Sync with browser account and Danger now sit under Settings. Reset total views sits under Danger, next to Reset everything. Both resets now ask you to type a phrase before they delete anything: `delete everything` for Reset everything, and `delete views` for Reset total views. Any other answer, or Cancel, deletes nothing and shows "Nothing was deleted: type the phrase exactly to confirm." Reset everything stays disabled while sync is on.

Not done yet: the new layout and the typed prompts were checked only on the local test page, not on the live YouTube Music site. The end-to-end test does not cover a wrong answer to Reset total views (review finding F1, accepted). The unit tests cover that rule.

## Try it

1. Run `npm --prefix extension run build`, then load `extension/dist` as an unpacked extension in Chrome, and open YouTube Music.
2. Open the fivehearts menu. The main list shows Show songs, the categories, + Create category, and Settings ›. It shows no Danger entry and no sync checkbox.
3. Open Settings ›. You should see Export ratings, Import ratings, the Sync with browser account checkbox, and Danger ›.
4. Open Danger ›. You should see Reset total views and Reset everything. While sync is on, Reset everything is greyed out with the hint "Turn off Sync with browser account first."
5. Click Reset total views and type `delete views`. Your play counts on this device are deleted; your ratings stay.
6. Optional, with sync off: click Reset everything and type `delete`. Nothing is deleted and the notice appears. Then type `delete everything` to delete this device's ratings, songs and loved dates. The synced copy stays.

## Checked

- Main list shows Show songs, the categories, + Create category, Settings ›, and the status line, with no Danger and no sync checkbox: ran. The menu panel tests passed in the check run, and `menu.png` was viewed.
- Settings view shows Back, Export ratings, Import ratings, the sync checkbox, Danger ›, and the status line; Back goes to the main list: ran. The menu panel tests passed, and the end-to-end suite opens Settings through its helper.
- Danger view shows Back to Settings, the title, the note, both resets, and the status line; Reset everything is disabled with the hint while sync is on: ran. The Danger end-to-end test passed, and `danger.png` was viewed.
- Reset everything asks for `delete everything`; the exact text deletes, while Cancel, an empty answer and other text delete nothing and show the notice: ran. The unit tests in `reset.test.ts` passed, and the end-to-end test types `delete`, then `delete everything`.
- Reset total views asks for `delete views` and deletes only the play counts: ran. The play end-to-end test passed, and the ratings stayed unchanged.
- check and e2e pass: ran. `npm --prefix extension run check` gave 244 of 244 unit tests passing with a clean type check. `npm --prefix extension run e2e` gave 12 of 12 passing. Both totals were read from the output files.

## Unsure choices

None. The owner's words set D1 to D3. The assistant recorded D4 to D7 with the source `assistant`, and none was less than 75 percent sure. For information: D4 requires an exact match, so a capital letter or a typo makes the reset refuse, which costs one more try. D5 makes Back in Danger return to Settings.

## Undo

On `master`, revert the work item's commits, newest first. This restores the old menu and the OK dialogs:

```powershell
git revert --no-edit a9cc6e2..HEAD
```

## Needs you

- Check the new menu layout and both typed prompts on the live YouTube Music site, in your own browser, following Try it. The tests ran only on the local test page, and the live site's markup may differ.
- Nothing was pushed, and no pull request was opened.

## Lessons

- The end-to-end tests depend on what earlier tests leave behind. The "ratings come back" test fails when run alone. That was already true before this item, but it made checking one step at a time harder.
- Give each end-to-end helper a clear start state, so that one test can run alone.

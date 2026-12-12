---
id: 02
status: done
blocked_by: []
owns: [extension/src/menu-panel.ts, extension/src/menu.ts, extension/test/menu-panel.test.ts, extension/test/menu.test.ts]
---

# Regroup the menu views: Settings holds Sync and Danger, Danger holds both resets

## Goal

The panel draws the three views as the spec's D1, D2, D5, D6 and D7 say: the main list keeps Settings and the status
line; Settings holds Export, Import, the sync checkbox and Danger; Danger holds Reset total views and Reset everything.

## Acceptance

- [x] Main view in `extension/src/menu-panel.ts`: Show songs ›, the categories, + Create category, Settings › (class `fivehearts-item fivehearts-to-settings`, calls `onView("settings")`), and the status line (class `fivehearts-sync-status`). It has no Danger entry and no sync checkbox.
- [x] Settings view: ‹ Back (class `fivehearts-item fivehearts-back`, calls `onView("main")`), the title "Settings", Export ratings, Import ratings, the sync label "Sync with browser account" with its checkbox (class `fivehearts-sync`, same checked, disabled and onChange behaviour as now), Danger › (class `fivehearts-item fivehearts-to-danger`, calls `onView("danger")`), and the status line.
- [x] Danger view: ‹ Back (class `fivehearts-back`, calls `onView("settings")`, not main), the title "Danger zone", one note that says what each action deletes, Reset total views (class `fivehearts-item fivehearts-reset-plays`, calls `onResetPlays`), Reset everything (class `fivehearts-item fivehearts-danger fivehearts-reset`, disabled when `resetAllowed` is false, calls `onReset`), the hint "Turn off Sync with browser account first." when it is disabled, and the status line.
- [x] The props of `MenuPanelProps` and the `PanelView` type are unchanged.
- [x] `extension/src/menu.ts`: the controller's behaviour is unchanged (the view resets to main on open and close, `resetAllowed` is `syncOn !== true`, the callbacks call the host). Only comments that describe the old layout change.
- [x] Tests in `extension/test/menu-panel.test.ts` and `extension/test/menu.test.ts` describe the new layout: the order of the main list, Settings and Danger; Back from Danger goes to settings; the sync checkbox is found in Settings and not in the main view; Reset total views is found in Danger and not in Settings. The tests that clicked the sync checkbox or the Danger entry from the main view now open Settings first.
- [x] From the `extension` folder, `node --test test/menu-panel.test.ts test/menu.test.ts` exits 0, and the output file shows every test passing. The whole-project check is run by the lead, not here.

## Notes

- Read `extension/src/menu-panel.ts` (`mainView`, `settingsView`, `dangerView`, `menuPanel`) and `extension/src/menu.ts` first.
- Use `h()` calls only, never JSX or HTML strings. Keep every existing class name; the end-to-end tests use them.
- Keep one status line per view, each with class `fivehearts-sync-status`.
- Do not change any other file. Do not run `git add` or `git commit`; the lead commits.
- Before the code change, `node --test test/menu-panel.test.ts test/menu.test.ts` gave 30 tests, 13 pass, 17 fail (the moved tests failed as expected).
- After the change, the same run gave 30 tests, 30 pass, 0 fail (menu-layout.txt). `menu.ts` needed no change: its comments hold no old layout.
- `npx tsc -p tsconfig.json --noEmit` exited 0 with no `error TS` lines (tsc-layout.txt).
- Run the two test files together, with output sent to `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad\menu-layout.txt`, and read the totals from that file.
- Also run `npx tsc -p tsconfig.json --noEmit` from the extension folder, with output sent to `...\scratchpad\tsc-layout.txt`. The only error allowed is in `src/page.ts`, if any, and only for a prop it does not yet pass; report it, and do not edit page.ts.

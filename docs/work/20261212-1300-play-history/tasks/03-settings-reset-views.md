---
id: 03
status: done
blocked_by: [02]
owns: [extension/src/menu.ts, extension/src/menu-panel.ts, extension/test/menu.test.ts, extension/test/menu-panel.test.ts]
---

# Add Reset total views to the Settings view

## Goal

The Settings view has a "Reset total views" button that calls a new host callback. The menu does not decide
anything itself; the page asks for the confirmation and deletes the counts (task 04).

## Acceptance

- [x] `MenuHost` in `extension/src/menu.ts` has `resetPlays: () => void`, and the menu passes it to the panel as `onResetPlays`.
- [x] The Settings view of `extension/src/menu-panel.ts` shows, after Import, a button with the class `fivehearts-item fivehearts-reset-plays` and the text "Reset total views". Clicking it calls `onResetPlays` once. The main view and the Danger view are unchanged.
- [x] Tests: `menu-panel.test.ts` checks that the button is in the Settings view, not in the main view, and that its click calls `onResetPlays`. `menu.test.ts` checks that the host's `resetPlays` is called once when the button is clicked in Settings, and that the existing tests still pass (their host stubs get a `resetPlays` function).
- [x] From the `extension` folder, `node --test test/menu.test.ts test/menu-panel.test.ts` exits 0, and the output file shows every test passing. The whole-project check is run by the lead, not here.

## Notes

- Read `extension/src/menu-panel.ts` (the Settings view and its Export and Import buttons) and `extension/src/menu.ts` (`MenuHost`, `View`) first. Follow the Export button's pattern for the new one.
- Use `h()` calls only, never JSX or HTML strings.
- The test host stubs are in `extension/test/menu.test.ts` (`setup`) and `extension/test/menu-panel.test.ts`; add the new callback to each.
- Do not change any other file. Do not run `git add` or `git commit`; the lead commits.
- Run the two test files together, with output sent to `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad\settings-reset.txt`, and read the totals from that file.
- Before the code change, the new tests were written and run: 26 tests, 24 pass, 2 fail (the two new Settings tests), as the spec requires.
- After the change: `node --test test/menu.test.ts test/menu-panel.test.ts` gives 26 tests, 26 pass, 0 fail (exit 0). Output in `settings-reset.txt`.
- `npx tsc -p tsconfig.json --noEmit` gives two errors, both in `src/page.ts`: line 312 (tableRows, 5 of 6 arguments, expected) and line 337 (`resetPlays` missing from the page's MenuHost object, expected until task 04).

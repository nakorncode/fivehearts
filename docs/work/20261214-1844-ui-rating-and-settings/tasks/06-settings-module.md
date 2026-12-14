---
id: 06
status: done
blocked_by: []
owns: [extension/src/settings.ts, extension/test/settings.test.ts]
---

# Device settings: one setting, "ask before clearing hearts", on by default

## Goal

`settings.ts` holds the device settings. It has one setting for now, `askBeforeClear`, which defaults to `true`, and it
loads and saves that setting on this device.

## Acceptance

- [x] `SETTINGS_KEY` is exported and equals `"fivehearts.settings.v1"`. Test: `settings.test.ts`.
- [x] `DEFAULT_SETTINGS` is `{ askBeforeClear: true }`. Test: `settings.test.ts`.
- [x] `loadSettings(storage)` returns the saved settings. Blocked storage, missing key, bad JSON, a non-object, and a non-boolean `askBeforeClear` all give the default for that field. Unknown fields are ignored. Test: `settings.test.ts`.
- [x] `saveSettings(storage, settings)` writes the JSON under `SETTINGS_KEY` and returns `false` instead of throwing when storage refuses. Test: `settings.test.ts`.
- [x] `withAskBeforeClear(settings, value)` returns a new object with that field set, and does not change its argument. Test: `settings.test.ts`.

## Notes

- Use the `StorageLike` type from `./library.ts`, as `icons.ts` and `table-columns.ts` do.
- Model the functions on `loadIcons` and `saveIcons` in `icons.ts`: the same try blocks and the same tolerance.
- Tests first, in `test/settings.test.ts`, then the module. Run `node --test test/settings.test.ts` from `extension/`, output to a file in the scratchpad, and read the totals from it.
- At the end run `npm --prefix extension run check` in the foreground with a 600000 ms timeout, output to a file in the scratchpad. It must pass.
- Do not write HTML strings. Do not change any other file. Do not change this task's status or ticks.

## Result

- Tests written first; before `settings.ts` existed, `node --test test/settings.test.ts` failed (module not found).
- Added `extension/src/settings.ts` and `extension/test/settings.test.ts`.
- `node --test test/settings.test.ts`: 12 tests, 12 pass, 0 fail.
- `npm --prefix extension run check`: exit 0; 427 tests, 427 pass, 0 fail.

---
id: 07
status: done
blocked_by: [04, 06]
owns: [extension/src/reset.ts, extension/test/reset.test.ts]
---

# Reset deletes the column-order and settings keys too

## Goal

`DEVICE_KEYS` lists the eight device keys, so "Reset everything" deletes the column order and the settings with the rest.

## Acceptance

- [x] `DEVICE_KEYS` is exactly the library, category, details, plays, icons, columns, column order and settings keys, in that order. Test: `reset.test.ts`.
- [x] `clearDevice` removes all eight keys and keeps other keys. Test: `reset.test.ts`.
- [x] The sync leftover keys and `clearSyncLeftovers` keep their behaviour. Existing tests pass.

## Notes

- Import `ORDER_KEY` from `./table-columns.ts` and `SETTINGS_KEY` from `./settings.ts`, next to the existing imports.
- Append them to `DEVICE_KEYS` after `COLUMNS_KEY`. Change the comment above `DEVICE_KEYS` from "six keys" to "eight keys" and list the new ones.
- Update the existing tests that list six keys so they list eight, and add a case that `clearDevice` removes the two new keys.
- Tests first, in `test/reset.test.ts`, then the change. Run `node --test test/reset.test.ts` from `extension/`, output to a file in the scratchpad, and read the totals from it.
- At the end run `npm --prefix extension run check` in the foreground with a 600000 ms timeout, output to a file in the scratchpad. It must pass.
- Do not write HTML strings. Do not change any other file. Do not change this task's status or ticks.

## Result

- `node --test test/reset.test.ts` (run from `extension/`): 18 tests, 18 pass, 0 fail. Before the change the new `DEVICE_KEYS` assertion failed as expected (six keys against eight).
- `npm --prefix extension run check`: exit 0, 428 tests, 428 pass, 0 fail.

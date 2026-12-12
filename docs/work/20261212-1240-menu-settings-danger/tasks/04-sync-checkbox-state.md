---
id: 04
status: done
blocked_by: [02]
owns: [extension/src/menu.ts, extension/test/menu.test.ts]
---

# Keep the sync checkbox in step with the stored sync state

## Goal

When the user changes the Sync with browser account checkbox while the menu stays open, the checkbox shows the
state that the storage now holds. A later redraw must not show the old state.

## Acceptance

- [x] A menu test toggles the sync checkbox on and then off while the menu stays open, and after each change the checkbox is checked as the host's enabled state says.
- [x] The host's enable callback is called with the new value on each change, as before.
- [x] The test fails before the change and passes after it.
- [x] `npm --prefix extension run check` exits 0 with every test passing. Read its totals from its output file.
- [ ] The end-to-end test named "ratings come back from the browser's sync store after the site data is cleared" passes in the full suite. This is checked by task 03's run, not here.

## Notes

- The cause, found by a logged run of the end-to-end test: the controller's sync signal is only updated in `refresh`, so after a checkbox change the signal keeps the old value. A later redraw can then set the checkbox to that old value, while the storage holds the new one.
- In `extension/src/menu.ts`, the `onSync` callback inside `View()` currently reads `onSync: (on) => host.sync?.enable(on)`. Change it to:

```ts
onSync: (on) => {
  host.sync?.enable(on);
  // enable writes the sync on or off key at once, so the stored state is read back here.
  syncOn.value = host.sync ? host.sync.enabled() : null;
},
```

- Check that `enable` in the syncer writes the sync key before it returns. It does: `enable` sets the key, and only then starts `run()`. Do not change the syncer.
- In `extension/test/menu.test.ts`, add the test with a host whose `sync` has `enabled` and `enable` backed by one boolean. Open the logo, then set the checkbox `checked` to true, dispatch a `change` event, flush, and assert the checkbox is checked. Then do the same with false. Read `menu.test.ts` first to reuse its setup and its flush helper.
- Do not change any other file. Do not run git add or git commit; the lead commits.
- Run `menu.test.ts` alone, with its output sent to `C:\Users\nakorncode\AppData\Local\Temp\claude\s\089065737094\scratchpad\menu-sync.txt`. Read the totals from that file.
- Run `npm --prefix extension run check` once in the foreground with a timeout of 600000 ms, sending its output to `check-sync.txt` in the same folder, and read the totals from it.
- Do not run the end-to-end suite here.
- Before the menu.ts change, `node --test test/menu.test.ts`: 8 tests, 7 pass, 1 fail (the new sync test, `false !== true` at the status redraw), output in scratchpad menu-sync-before.txt.
- After the change, menu.test.ts alone: ℹ tests 8, ℹ pass 8, ℹ fail 0 (scratchpad menu-sync.txt).
- `npm --prefix extension run check`: ℹ tests 200, ℹ pass 200, ℹ fail 0, no "error TS", exit 0 (scratchpad check-sync.txt).

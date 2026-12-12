---
work_item: 20261212-1712-remove-browser-sync
created: 2026-12-12T19:10:00+07:00
---

# Report: Remove browser sync; keep export and import as the only transfer

## Result

The extension no longer copies ratings to the browser account. The Settings view now holds only Export ratings,
Import ratings and Danger, with no sync checkbox and no sync status. Reset everything is always available, with no
sync hint. The extension no longer asks for the browser's storage permission, and its bridge script is gone. When a
YouTube Music page opens, the extension removes the two leftover sync keys once. Ratings, categories, song details
and play counts are not touched.

Not done yet: the copy the browser already holds in the owner's account is not deleted, and the extension cannot
reach it any more. Export and import still have no end-to-end test; the unit tests cover them. The live site has not
been checked by hand.

## Try it

1. In the extension folder, run `npm ci` and then `npm run build`.
2. Open `chrome://extensions`, turn on Developer mode, choose Load unpacked, and pick the `dist` folder.
3. Open music.youtube.com, click the round logo button, then Settings. You should see Back, Export ratings, Import
   ratings and Danger. There should be no sync checkbox.
4. Open Danger. You should see the note, Reset total views and Reset everything. Reset everything should be
   enabled, with no hint below it.

## Checked

- No file names the browser storage, the bridge, the relay or the syncer: ran, the grep prints nothing.
- The built manifest asks for no permission and declares one content script for the page: ran, in the build test.
- Settings lists Back, Export ratings, Import ratings, Danger and the status line, with no checkbox: ran, in the menu
  unit tests and the end-to-end suite.
- Danger holds Reset total views and Reset everything, Reset everything is always enabled, and no sync hint shows: ran,
  in the unit and end-to-end tests.
- Leftover sync keys are removed once on page load, and the other keys stay: ran, in the reset unit tests and an
  end-to-end test.
- Export ratings and Import ratings keep working: ran, in the unit tests. No end-to-end test exists for them, before
  or after this change.
- Reset everything removes the library, category, song detail and play keys: ran, in the reset unit tests and the
  end-to-end suite.
- `npm --prefix extension run check` passes: ran, 228 passing, 0 failing, with no type errors.
- `npm --prefix extension run e2e` passes, and the screenshots are looked at: ran, 12 passing, 0 failing. The menu and
  Danger screenshots were looked at and match the new layout.
- The README, the store text and the glossary no longer describe sync: read.

## Unsure choices

None. Every choice in the spec was taken with at least 75 percent confidence, or it was the owner's own decision. The
one that needs the owner's attention is that the browser's copy stays where it is (see Needs you).

## Undo

The work is on branch `loom/20261212-1712-remove-browser-sync`, merged into `master` by fast-forward. To take it back,
revert the commits from the newest to the oldest: `2ee00e1`, `4c08ae3`, `7a0e3c4`, `e5ac734`, `cdabbd1` and the
specification commit `9a204d6`, with `git revert`, one at a time.

## Needs you

- person: check the menu and Danger on the live YouTube Music site by hand. The run checked the local fixture page only.
- person: the copy the browser already holds in your account (the old synced ratings) is not deleted. The extension
  can no longer read or change it. If you want it gone, clear it in your browser's sync settings by hand.
- person: update the store listing from `extension/STORE.md`. Its privacy text changed, and the permission is removed.
- No command is needed to push. Nothing has been pushed.

## Lessons

- Before writing an acceptance item that names a test, check that the test exists. The spec named an end-to-end export
  test that the suite never had.
- Keep the end-to-end suite green between tasks where you can. It was red from task one until task three here, which
  made the middle tasks harder to judge.

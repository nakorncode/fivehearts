---
work_item: 20261208-1544-userscript-extension-package
created: 2026-12-08T16:05:00+07:00
---

# Report: Package the userscript as an unpacked Chrome and Edge extension

## Result

The same code that runs as the userscript can now be loaded in Chrome or Edge as an unpacked extension, with no
userscript manager. The folder `extension/` holds the manifest, a build step that copies the userscript into it,
a README and a test. The userscript stays the only source: rebuild the copy after each change. Not done: publishing
to the Chrome Web Store or Edge Add-ons, icons, and a real load in a browser, which was not tried here.

## Try it

1. Open a terminal in the repository and run `node extension/build.js`. The copy `extension/fivehearts.js` is current.
2. In Chrome, open `chrome://extensions`, turn on Developer mode, click Load unpacked, and choose the `extension` folder. In Edge, do the same at `edge://extensions`.
3. Open music.youtube.com and play a song. The hearts show on the bar, as they do with the userscript.

## Checked

- `node --test extension/test/extension.test.js` passes, covering the manifest fields, the version against the userscript header, and that the two files are identical: ran, 4 of 4 pass (`target/r23-extension-test.log`).
- Running `node extension/build.js` leaves `extension/fivehearts.js` equal to the userscript: ran, `cmp` reports identical (`target/r23-build.log`).
- `node --check extension/fivehearts.js` passes: ran (`target/r23-check.log`).
- The Checks section of `AGENTS.md` names the extension test next to the userscript test: read, one line added, nothing else changed.
- `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` still pass: ran by a separate tester run, 73 passed and 0 failed (`target/r23-cargo-test.log`). Clippy and the tests ran at the same time, not one after another; both exited 0.

## Unsure choices

None above the 75 percent line. The choice that matters most is `"world": "MAIN"` (decision D3): it needs Chrome 111 or Edge 111 or later. On an older browser the script would not see the player. The README states the requirement.

## Undo

Revert the commits of this work item, newest first, from the close commit back to the commit that opened it (`f6ddc1b`). In order: `docs: close`, `docs: link R23 to its work item` (`03b3c08`), `feat: package the userscript as an unpacked Chrome and Edge extension` (`6bd28d9`), and `docs: open` (`f6ddc1b`). The roadmap row returns to `specified` with the revert. Nothing is stored in the browser by this item.

## Needs you

- person: load the extension once in Chrome or Edge with the steps of "Try it", and confirm the hearts show on a song. This was not tried here.
- The repository has no git remote, so there is nothing to push. No command is needed.

## Lessons

- A probe that clicked a row's Like button on the owner's account, because one selector matched it, should have matched menu buttons only, and the probe should have read the labels before any click. Read button labels first, then click only the named one.
- Running clippy and the tests in one tester call at the same time, not one after another as the brief said, saved time but skipped the one-at-a-time order. Keep the order in the brief.

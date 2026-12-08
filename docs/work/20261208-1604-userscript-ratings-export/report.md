---
work_item: 20261208-1604-userscript-ratings-export
created: 2026-12-08T17:05:00+07:00
---

# Report: Export and import the ratings as one JSON file

## Result

The owner can save every heart rating and every category to one file, `fivehearts-ratings.json`, with the "Export ratings" button. "Import ratings" loads that file back. Importing merges: a rating already set in this browser is kept, and new categories from the file are added. A file that is not a ratings file is refused with a message, and nothing changes. Not done: replacing the ratings on import, sync between devices (R17), and a real-browser check of the refusal message (the node tests cover the refusal).

## Try it

1. Open a playlist on music.youtube.com, start a song, and set a few hearts.
2. Click "Export ratings". The browser saves `fivehearts-ratings.json`.
3. Before this step, export a file (step 2). Then clear the site data for music.youtube.com, or open the page in another browser profile. The hearts are gone there.
4. Open a playlist, click "Import ratings", and choose the file. The hearts come back on the rows.

## Checked

- Node tests for the export text, the import check and the merge: 36 of 36 pass, the 28 old tests and 8 new ones: ran (`target/r15-userscript-test.log`).
- Browser, on the playlist page, with the file set on the input in the page (no file saved, no alert shown): an import added a rating (4 hearts on its row) and a new category; a second import kept the rating at 4; the export matched the library; the owner's local data was restored afterwards: ran.
- `node extension/build.js` and the extension test: exit 0, and 4 of 4 pass: ran (`target/r15-build.log`, `target/r15-extension-test.log`).
- `node --check userscript/fivehearts.user.js`: exit 0: ran (`target/r15-check.log`).
- `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` still pass: ran, by a tester run; 65, 8 and 0 tests passed, and clippy reported no warnings (`target/r15-cargo-test.log`). Clippy and the tests ran at the same time, not one after another, as the first run did; both exited 0.
- Review of the change against the spec: pass, by the reviewer (`review.md` of this work item, removed at close, kept in git history).

## Unsure choices

- Merge rather than replace on import (decision D4, a proposal): a rating in the file never replaces one already set here. Cost: if the owner wants the file to win, it is a one-line change. The question is in `questions.md`.
- A rating in a category that is in neither the file nor the library is stored but not shown in the chooser (review finding F1, a proposal). Cost: such a rating is kept but cannot be reached until the category exists.
- Export while the library is unreadable writes an empty file that looks valid (review finding F3, a proposal). Cost: a backup made in that state holds no ratings.
- An import while the library is unreadable is not saved, and no notice is shown (review finding F2, an accepted debt; rating behaves the same way).

## Undo

Revert the commits of this work item, newest first, from its close commit back to the commit that opened it (`ec4bd96`). In order: `docs: close`, `feat: export and import the ratings as one JSON file` (`932f42d`), and `docs: open` (`ec4bd96`). The roadmap row returns to `specified` with the revert. Reverting the code does not change ratings already stored in the browser, except for an import the owner made.

## Needs you

- person: try the four steps of "Try it" in Chrome or Edge. The userscript manager was not tried; the script was pasted into one browser tab.
- Decide the proposals F1, F3 and D4, or accept them. See `questions.md` for D4.
- No command to run: the repository has no git remote, so nothing to push.

## Lessons

- A page cannot load the script from localhost: Trusted Types blocks a script element, and a page fetch to localhost hangs. Every browser check therefore pastes the whole script. A loader that works without a paste would make the checks cheap.
- The tester brief asked for one command at a time, and it ran clippy and the tests together twice. Put the order into each command line, or run the commands in separate calls.

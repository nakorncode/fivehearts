---
work_item: 20261211-1734-ui-framework
created: 2026-12-11T18:12+07:00
---

# Report: Move the menu and the song table to Preact

## Result

The menu and the song table are now drawn with Preact, and their state is held in Preact Signals. What you see and what you can do is the same as before: the floating menu with its categories, create, export, import and sync; and the song table with sortable columns, filters, and the three play buttons. The change is one switch-over, with no period of two styles.

Not done yet: the Trusted Types rule on the live page is still unverified for code in the content script, so a person should check the live site (see Needs you). The content script is about 70 percent larger when gzipped, from 15,139 to 25,710 bytes. The menu also still draws synchronously after each change, for one older test that the spec does not own; that can be cleaned up later.

## Try it

1. Run `npm --prefix extension run check` in the repository. Expect the command to exit with code 0, and 186 tests to pass.
2. Run `npm --prefix extension run e2e`. Expect 10 tests to pass. This needs the Chromium browser for Playwright, which is already installed here.
3. Run `npm --prefix extension run build`, then in Chrome open `chrome://extensions`, turn on Developer mode, and choose Load unpacked on the folder `extension/dist`.
4. Open music.youtube.com and click the round logo at the bottom right. The menu opens. Choose Show songs. Expect the song table, with sortable headers, the Category, Lowest hearts and Highest hearts filters, and the buttons Play selected, Play all matching, and Play all matching, shuffled.

## Checked

- The check passes: every unit test passing: ran, `npm --prefix extension run check` after the review fix: exit 0, 186 of 186 tests pass.
- The end-to-end tests pass, and the menu and table screenshots are viewed: ran, `npm --prefix extension run e2e`: 10 of 10 pass; the menu and song table screenshots were viewed and look as before.
- The menu shows Show songs, the category list, create, export, import, the sync checkbox and the rating chip: ran, through the end-to-end run and the menu screenshot.
- The song table sorts, filters, and plays selected, all matching and shuffled: ran, through the table unit tests and the end-to-end run.
- No source file writes HTML strings into the page: ran, through the guard test, which passes on the source folder.
- The two framework packages are runtime dependencies at the versions in D2: read, in `extension/package.json`, which lists `@preact/signals` 2.12.0 and `preact` 11.3.0 under `dependencies`.
- The successor stack record exists, the old record is deleted, and the instruction file links the successor: read, the decision folder holds the sync route record and `20261211-1734-stack.md`; `AGENTS.md` links the new file.
- The gzipped content script size before and after is recorded: read, in the task 10 notes: 25,710 bytes against 15,139 at the baseline, about +70 percent. Not a gate.

## Unsure choices

None. No decision has a source starting with `proposed`, and no choice was recorded as less than 75 percent sure. The Trusted Types question is a risk that is still open, not a choice: see Needs you.

## Undo

Revert the commits of this work item, newest first, with `git revert`. They run from `a4a4fe6` (the spec) to the closing commit, through the task commits `63fde17`, `c791897`, `37e1cae`, `788e240`, `bcc7423`, `3e7f3a4`, `445c346`, `dc4ce49`, `4bf0f0a`, `0145abf` and `6920f34`. Reverting the stack decision commit `4bf0f0a` also restores the deleted record `20261210-0935-stack.md`.

## Needs you

- person: open music.youtube.com in your own browser, with the extension loaded from `extension/dist`. Check that the menu opens, Show songs opens the song table, and play works from the table. The end-to-end tests run on a local page, so the live site has not been checked. The Trusted Types question is settled only by this check.
- person: decide whether a content script about 70 percent larger, at 25,710 bytes gzipped, is acceptable. The spec records the number and does not gate on it.

Nothing was pushed. The repository has no remote.

## Lessons

- The task text named a re-export and a return shape that the code could not give; check a task's claims against the code before the implementer starts.
- Any test that reads the DOM right after a Preact change needs a flush, and the spec did not plan for this, which pushed a synchronous render into the menu.

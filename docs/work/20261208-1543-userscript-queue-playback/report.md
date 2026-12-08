---
work_item: 20261208-1543-userscript-queue-playback
created: 2026-12-08T17:05:00+07:00
---

# Report: Play the shown rows next, in their order

## Result

A "Queue shown" button in the More group places the shown rows right after the song that plays, in the order they appear on the page. The queue is never cleared. With no song playing, the button starts nothing and shows "Play a song first". It clicks only the "Play next" menu item and never clicks Like or Dislike.

## Try it

1. Open a playlist or search page, and start one song from the list.
2. Sort or filter the list if you want. Hidden rows are skipped.
3. Open the More group in the bottom panel and press "Queue shown". The label shows how many rows were added and how many failed.
4. The queue now lists the shown rows right after the song that plays, in their shown order, before the rest of the queue.

## Checked

- Idle player: "Queue shown" showed "Play a song first" and clicked no row. The log stayed empty. Ran in the browser.
- Song playing: with the filter set to "Rated", three rows were shown, one of them the playing song. The button showed "Queued 2, failed 0". The queue after the playing song held the other two shown rows in their shown order, then the rest of the playlist. The log held two "Play next" entries and no other label. Ran in the browser.
- Cleanup: the three test ratings were removed (0 left), the filter was reset to all, and the queue was dismissed (52 entries to 0, playback stopped). Ran in the browser.
- A missing menu or item counts as failed and the loop goes on. The busy flag is reset in a `finally` block (fix F1, commit `1e067ab`). Read in the code, not run in a browser.
- Tests: userscript 36 pass, 0 fail. Extension 4 pass, 0 fail. `node --check` exits 0. `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` and `cargo test` exit 0, with 65 and 8 tests passing. Ran.

## Unsure choices

- The label "Play next" is in English only. On a page in another language every row counts as failed.
- Only three rows were run end to end. A list of several dozen rows was not run, and its timing (about 0.5 s per row plus the menu wait) was not measured.
- F2 (accepted debt): a menu still closing from a previous row could match in `openPlayNext`. The 400 ms wait makes this unlikely. Only a browser run on a long list could show it.
- Decisions D1 to D6 are the assistant's. None is proposed, so there is no `questions.md`.

## Undo

No data migration. Revert newest first: the close commit, then `e3baf5d` (review record), `1e067ab` (F1 fix), `359a8a0` (feature) and `4305138` (note removal).

## Needs you

- person: on a real playlist, start a song, press "Queue shown", and check the queue order against the list. Do this once with a long list.
- No command to run: the repository has no git remote, so nothing to push.

## Lessons

- A browser check plays songs and changes the owner's queue. Clean up at the end: remove the test ratings, reset the filter and dismiss the queue.

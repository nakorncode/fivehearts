---
id: 05
status: done
blocked_by: [04]
owns: [extension/e2e/extension.test.ts]
---

# Check the play counts, the table columns and the reset in the local browser

## Goal

The end-to-end suite proves that a song change is counted, that the table shows the counts, and that Settings
› Reset total views removes them, with sync left off.

## Acceptance

- [x] One new test, placed after the existing Danger reset test and before "ratings come back from the browser's sync store after the site data is cleared", covers in order: the player's song is set to song A and the test waits 1.2 s; it is set to song B, waits 1.2 s; it is set to song A and waits 1.2 s. The stored counts then have A with total 1 and B with total 1, and each has a `last` that is a number above 0.
- [x] The test opens Show songs, and the table shows "Plays here" and "Last played here" headers, and the Sparkle row (song A, the one song the test rates) shows 1 in its Plays column. The screenshot is written to `plays.png` in `SHOTS`.
- [x] Settings › Reset total views is clicked with the dialog accepted; afterwards `localStorage.getItem("fivehearts.plays.v1") === null`, and the ratings are unchanged.
- [x] The test leaves sync off and the player's song as the fixture had it, and it closes the table and the menu.
- [x] `npm --prefix extension run e2e` exits 0 with every test passing, read from its output file: `e2e-plays-v4-full.txt`, tests 12, pass 12, fail 0, exit 0.

## Notes

- Read `extension/e2e/extension.test.ts` in full first. It uses a shared page, the helpers `library()`, `NOTICE`, `SHOTS` and `errors`, and it runs its tests in file order. Follow its patterns and names.
- The fixture has `<div id="movie_player">` and sets `getVideoData` to return `{ video_id: id }` for a helper; find that helper (near line 33) and set the song through it. Wait at least 1.2 s after each change, because the page samples once a second.
- Read the stored counts with `localStorage.getItem("fivehearts.plays.v1")` and parse them in the test.
- Accept the dialog with `page.once("dialog", (dialog) => dialog.accept())` before each click that opens a confirmation.
- Use the menu selectors that the Danger test uses: the logo `page.getByRole("button", { name: "fivehearts menu" })`, Settings ›'s button `fivehearts-to-settings`, and Back's `fivehearts-back`. The new button is `button.fivehearts-reset-plays`.
- Do not change any other file. Do not run `git add` or `git commit`; the lead commits.
- Run the end-to-end suite once in the foreground with a timeout of 600000 ms, only after the new test passes alone. The lead runs the full suite.
- Alone, the first run failed at openTable (no Sparkle row): in a fresh profile nothing is rated, and the table lists only rated songs (library null, 0 table rows logged).
- The test now rates Sparkle 4 and 前前前世 2 from the queue hearts first. Run alone with `--test-name-pattern`: tests 1, pass 1, fail 0 (e2e-plays-two.txt); plays.png written to SHOTS.
- The full suite is not run here; the acceptance item for it stays for the lead.
- Lead fixes after the full run, which failed twice in file order and passed alone. (1) Earlier tests play songs through the app's queue, and the fixture's player follows them, so counts from them were already there: the test now clears the plays key before it counts. (2) The rating through the queue's label buttons rated a different song in file order, so the test rates Sparkle through the current-song hearts (`.fivehearts-current`), which rate the song the player reports; `playSong` also makes a DOM change so the hearts redraw. (3) The table check now waits only for the Sparkle row, because song B is no longer rated; `openTable` takes the titles to wait for. The count of B is still checked in the stored counts.
- The screenshot `plays.png` was viewed: the Plays here and Last played here columns show 1 and 2026-12-12 for the two counted songs, and 0 and an empty date for the other.
